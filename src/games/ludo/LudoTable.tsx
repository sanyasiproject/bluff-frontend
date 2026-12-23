// The Ludo table: tilted 3D board, standing gotis, a 3D dice and the players at their base corners
import { useKept } from '../../lib/useKept';
import { personOf, selfId } from '../../lib/seatShare';
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-goti.css';
import '../../styles/land-ludo-dice.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { LevelUp } from '../../components/LevelUp';
import { LiveVoiceButtons, LiveVoiceNotice } from '../../components/LiveVoice';
import { GameOver } from '../../components/Overlays';
import { QuickChat } from '../../components/QuickChat';
import { SeatSheet } from '../../components/tableParts';
import { useTableFx } from '../../components/TableFx';
import { TableInfo } from '../../components/TableInfo';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { useBack } from '../../lib/back';
import { cx } from '../../lib/cards';
import { confettiAt, reducedMotion } from '../../lib/motion';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { levelOf, LUDO_COLOR_HEX, type LudoColor, type LudoView } from '../../types';
import type { TableProps } from '../registry';
import { colorName, GOTI_HEX, MiniGoti, YouAreBanner } from '../turnkit/ColorMark';
import { Dice } from './Dice';
import { DiceDock } from './DiceDock';
import { BOARD_PAD, BOARD_SPAN, cornerOf, gotiSpots, turnPt, turnsFor, yardOf } from './geometry';
import { GotiLayer } from './Gotis';
import { LudoBoard } from './LudoBoard';
import { LudoClock, LudoBanner, type Banner } from './LudoHud';
import { LudoLooksSheet } from './LudoLooks';
import { LudoMenus, type LudoPanel } from './LudoMenus';
import { LudoOver } from './LudoOver';
import { LudoSeatCorner } from './LudoSeat';
import { lookOfPlayer, useLudoLooks } from './looks';
import { ludoSfx } from './sounds';
import { TwoDice } from './TwoDice';
import { dieFor, dieInHand, isDouble, moveChoices, useBoard, type Die, type DieGotis } from './diceTurn';
import { DICE_UI } from '../../fun/diceText';
import { useTimeouts } from '../../lib/useTimeouts';
import { OVER_TAIL_MS, useOverHold } from '../../lib/overHold';
import { BUBBLE_MS } from '../../lib/common';
import { watchNoteFor } from '../../lib/watchNote';

export function LudoTable(props: TableProps) {
  const lv = props.view.plugged?.kind === 'ludo' ? props.view.plugged.ludo : null;
  if (!lv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Setting up the board…</p>
      </main>
    );
  }
  return <LudoTableInner {...props} lv={lv} />;
}

function LudoTableInner({ view, actions, bubbles, auth, notes = [], lv }: TableProps & { lv: LudoView }) {
  const level = auth.user ? levelOf(auth.user.stats) : 1;
  const myLooks = useLudoLooks(level);
  // cleared on unmount, so no sound or effect fires after leaving
  const tm = useTimeouts();
  const [panel, setPanel] = useState<LudoPanel>(null);
  const [looksOpen, setLooksOpen] = useState(false);
  const [target, setTarget] = useState<string | null>(null);
  const [rolling, setRolling] = useState(false);
  const [busy, setBusy] = useState(false);
  const [point, setPoint] = useState<number | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [overSeen, setOverSeen] = useState(false);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [cell, setCell] = useState(0);
  const planeRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const startLevel = useRef<number | null>(null);
  useBack(() => setPanel('menu'));
  const { fx, layer: fxLayer } = useTableFx();

  const me = view.players.find((p) => p.id === view.meId);
  const watching = !me;
  const playing = view.phase === 'playing';
  const isHost = view.hostId === selfId(view);
  const turnEndsAt = useTurnEndsAt(view);
  const mySeat = lv.seats.find((s) => s.playerId === view.meId);
  const turns = turnsFor(useKept(mySeat?.color) ?? lv.seats[0]?.color);
  const myTurn = playing && lv.turnId === view.meId;
  const moverId = lv.movesFor ?? lv.turnId;
  const mover = lv.seats.find((s) => s.playerId === moverId);
  const turnSeat = lv.seats.find((s) => s.playerId === lv.turnId);
  const canRoll = myTurn && !lv.rolled && !busy;
  const name = (id: string | null | undefined) =>
    id === view.meId ? 'You' : ([...view.players, ...view.leftPlayers].find((p) => p.id === id)?.name ?? 'Someone');
  const teamOf = (id: string): 'a' | 'b' | null => (lv.teams?.[0].includes(id) ? 'a' : lv.teams?.[1].includes(id) ? 'b' : null);
  const partnerId = lv.teams?.find((t) => t.includes(view.meId))?.find((id) => id !== view.meId) ?? null;
  const fresh = bubbles.filter((b) => Date.now() - b.at < BUBBLE_MS);
  const bubbleOf = (id: string) => [...fresh].reverse().find((b) => b.from === id) ?? null;

  // shared looks: each seat's gotis in its player's style, the dice in the turn player's skin, the host's board
  const lookOf = (id: string | null | undefined) =>
    lookOfPlayer([...view.players, ...view.watchers].find((p) => p.id === id) ?? (id === view.meId ? { id } : undefined), view.meId, myLooks);
  const styleOf = (color: LudoColor) => lookOf(lv.seats.find((s) => s.color === color)?.playerId).goti;
  const diceBy = useRef<string>(lv.turnId ?? lv.last?.playerId ?? view.meId);
  if (lv.turnId) diceBy.current = lv.turnId;
  const boardLook = lookOf(view.hostId).board;
  const diceLook = lookOf(diceBy.current).dice;

  // one board square in px, kept in step with the screen
  useLayoutEffect(() => {
    const el = planeRef.current;
    if (!el) return;
    // the board svg shows 15.5 squares (a quarter-square margin each side), so a square is width / 15.5
    const measure = () => setCell(el.offsetWidth / BOARD_SPAN);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // two dice: the die my next tap uses; a die sent with a move counts as used at once, so the other one is ready for a quick second tap
  const two = lv.two ?? null;
  const [die, setDie] = useState<{ seq: number; die: Die } | null>(null);
  const [sent, setSent] = useState<{ seq: number; dice: [boolean, boolean] }>({ seq: -1, dice: [false, false] });
  const sentDice: [boolean, boolean] = sent.seq === lv.rollSeq ? sent.dice : [false, false];
  const can = useMemo<DieGotis>(() => {
    const of = (d: Die) => (two && myTurn && lv.rolled && !two.used[d] && !sentDice[d] ? two.movable[d] : []);
    return [of(0), of(1)];
  }, [two, myTurn, lv.rolled, sentDice[0], sentDice[1]]);
  const inHand = dieInHand(can, die?.seq === lv.rollSeq ? die.die : null);
  const bothFree = can[0].length > 0 && can[1].length > 0;
  const stepOf = (token: number): number | null => {
    const d = dieFor(can, inHand, token);
    return d === null ? null : (two?.dice?.[d] ?? null);
  };
  // the last two numbers stay on the dice until the next roll
  const lastTwo = useRef<[number, number] | null>(null);
  if (two?.dice) lastTwo.current = two.dice;

  const board = useBoard(lv);
  const spots = useMemo(() => gotiSpots(board.seats, turns, lv.joda === true), [board.seats, turns, lv.joda]);
  const legal = useMemo(
    () => new Set(myTurn && lv.rolled && mover ? (two ? (inHand === null ? [] : can[inHand]) : lv.movable).map((t) => `${mover.color}-${t}`) : []),
    [myTurn, lv.rolled, lv.movable, mover?.color, two, can, inHand],
  );
  const other = useMemo(() => new Set(two && mover ? can.flat().map((t) => `${mover.color}-${t}`).filter((k) => !legal.has(k)) : []), [two, can, legal, mover?.color]);
  const step = two ? (point === null ? null : stepOf(point)) : lv.dice;
  const ghost =
    point !== null && mover && step && (legal.has(`${mover.color}-${point}`) || other.has(`${mover.color}-${point}`))
      ? { color: mover.color, token: point, to: mover.tokens[point] < 0 ? 0 : mover.tokens[point] + step }
      : null;

  // a new game: remember my level for the level-up moment
  useEffect(() => {
    if (!playing) return;
    startLevel.current = personOf(view)?.level ?? null;
    setOverSeen(false);
  }, [view.phase === 'playing']);
  const myLevel = personOf(view)?.level ?? null;
  useEffect(() => {
    if (view.phase === 'over' && myLevel !== null && startLevel.current !== null && myLevel > startLevel.current) setLevelUp(myLevel);
  }, [view.phase, myLevel]);
  // the podium waits for the last move's hops (and any kill flying home), then a little more
  const lastMs = !lv.last || reducedMotion() ? 0 : ludoMoveMs(lv.last.from, lv.last.to, lv.last.captured.length);
  const overReady = useOverHold(view, false, board.lagMs + lastMs + OVER_TAIL_MS);

  // every roll: the dice sound; a six sparkles; the third six in a row loses the turn
  const lastRoll = useRef({ seq: lv.rollSeq, turn: lv.turnId, sixes: lv.sixes });
  useEffect(() => {
    const prev = lastRoll.current;
    lastRoll.current = { seq: lv.rollSeq, turn: lv.turnId, sixes: lv.sixes };
    setRolling(false);
    setDie(null);
    setSent({ seq: -1, dice: [false, false] });
    if (lv.rollSeq === prev.seq) return;
    if (two) return void rolledTwo(prev);
    ludoSfx.roll();
    if (lv.dice === 6) ludoSfx.six();
    if (lv.dice === 6 && prev.sixes >= 2) {
      tm.later(() => ludoSfx.bust(), 700);
      show({ kind: 'bust', text: 'Three 6s!', sub: `${name(prev.turn)} ${prev.turn === view.meId ? 'lose' : 'loses'} the turn` }, 700);
    } else if (lv.rolled && lv.movable.length === 0 && lv.turnId) {
      show({ kind: 'info', text: 'No move', sub: lv.turnId === view.meId ? 'Your turn passes' : `${name(lv.turnId)} can't move` }, 750);
    }
  }, [lv.rollSeq]);

  // two dice: what this roll has earned so far (a double, a kill, a goti home) and how many gotis it moved
  const earned = useRef({ double: isDouble(two), kill: false, home: false, moves: 0 });
  /** two dice rolled: the sound; the third double in a row loses the turn */
  function rolledTwo(prev: { turn: string | null; sixes: number }) {
    const double = isDouble(two);
    earned.current = { double, kill: false, home: false, moves: 0 };
    ludoSfx.roll(true);
    if (double || two?.dice?.includes(6)) ludoSfx.six();
    if (double && prev.sixes >= 2) {
      tm.later(() => ludoSfx.bust(), 700);
      show({ kind: 'bust', text: 'Three doubles!', sub: `${name(prev.turn)} ${prev.turn === view.meId ? 'lose' : 'loses'} the turn` }, 700);
    } else if (lv.rolled && two && two.movable[0].length + two.movable[1].length === 0 && lv.turnId) {
      const mine = lv.turnId === view.meId;
      const sub = double ? (mine ? DICE_UI.double : `Double! ${name(lv.turnId)} rolls again`) : mine ? 'Your turn passes' : `${name(lv.turnId)} can't move`;
      show({ kind: 'info', text: 'No move', sub }, 750);
    }
  }
  // each move: a bonus roll banner once the goti lands
  const lastSeq = useRef(lv.last?.seq ?? null);
  useEffect(() => {
    const last = lv.last;
    if (!last || last.seq === lastSeq.current) return;
    lastSeq.current = last.seq;
    if (two) {
      const got = earned.current;
      earned.current = { double: got.double, kill: got.kill || last.captured.length > 0, home: got.home || last.home, moves: got.moves + 1 };
      return;
    }
    const hops = last.from < 0 ? 1 : last.to - last.from;
    const landMs = last.from < 0 ? 450 : Math.min(190, 1500 / Math.max(1, hops)) * hops;
    if (last.bonus && playing && lv.turnId === last.playerId) {
      const why = last.captured.length > 0 ? 'for the kill' : last.home ? 'goti home' : 'for the 6';
      show({ kind: 'bonus', text: 'Bonus roll!', sub: `${name(last.playerId)} · ${why}` }, landMs + (last.captured.length ? 650 : 150));
    }
  }, [lv.last?.seq]);

  // two dice: both are done and the turn stays, so one more roll (its banner waits for the gotis to land)
  const wasRolled = useRef({ rolled: lv.rolled, turn: lv.turnId });
  useEffect(() => {
    const prev = wasRolled.current;
    wasRolled.current = { rolled: lv.rolled, turn: lv.turnId };
    const got = earned.current;
    if (!two || !playing || !prev.rolled || lv.rolled || !lv.turnId || got.moves === 0) return;
    if (lv.turnId !== prev.turn) {
      // my second die was skipped: say why the turn moved on
      if (prev.turn === view.meId && got.moves === 1 && mySeat?.place === null) show({ kind: 'info', text: 'No move', sub: "The other die can't move any goti" }, board.restMs() + 150);
      return;
    }
    const mine = lv.turnId === view.meId;
    if (got.double && mine) show({ kind: 'bonus', text: DICE_UI.double }, board.restMs() + 150);
    else show({ kind: 'bonus', text: 'Bonus roll!', sub: `${name(lv.turnId)} · ${got.double ? 'for the double' : got.kill ? 'for the kill' : 'goti home'}` }, board.restMs() + (got.kill ? 400 : 150));
  }, [lv.rolled, lv.turnId, lv.rollSeq]);

  // my turn starts: a chime
  useEffect(() => {
    if (myTurn && !lv.rolled) sfx.turn();
  }, [myTurn && lv.turnId]);

  const bannerTimer = useRef(0);
  function show(b: Omit<Banner, 'key'>, delay = 0) {
    window.clearTimeout(bannerTimer.current);
    bannerTimer.current = window.setTimeout(() => {
      setBanner({ ...b, key: Date.now() });
      bannerTimer.current = window.setTimeout(() => setBanner(null), 1700);
    }, delay);
  }
  useEffect(() => () => window.clearTimeout(bannerTimer.current), []);

  const send = async (move: { type: 'roll' } | { type: 'move'; token: number; die?: Die }) => {
    unlockSpeech();
    setBusy(true);
    if (move.type === 'roll') setRolling(true);
    const ok = await actions.gameMove({ kind: 'ludo', move });
    setBusy(false);
    if (!ok) setRolling(false);
    return ok;
  };
  const roll = () => canRoll && void send({ type: 'roll' });
  const pick = (token: number) => {
    setPoint(null);
    if (two) void pickTwo(token);
    else if (!busy) void send({ type: 'move', token });
  };
  // two dice: the goti moves by the die in hand, or by the other one when only that can move it
  const tapped = useRef({ token: -1, at: 0 });
  const pickTwo = async (token: number) => {
    const d = dieFor(can, inHand, token);
    // a double tap by accident mustn't move the same goti by both dice
    if (d === null || (tapped.current.token === token && Date.now() - tapped.current.at < 350)) return;
    tapped.current = { token, at: Date.now() };
    const seq = lv.rollSeq;
    const mark = (on: boolean) =>
      setSent((s) => {
        const dice: [boolean, boolean] = s.seq === seq ? [...s.dice] : [false, false];
        dice[d] = on;
        return { seq, dice };
      });
    mark(true);
    if (!(await send({ type: 'move', token, die: d }))) mark(false);
  };

  const onKill = (el: Element) => fx('missed', el, { text: 'KILL!', shake: true });
  const onHome = () => {
    ludoSfx.home();
    confettiAt(stageRef.current, { count: 30, spread: 0.8 });
  };

  /** my turn with both dice rolled, in a few words */
  function twoStatus(): string {
    if (inHand === null) return sentDice[0] || sentDice[1] || two?.used[0] || two?.used[1] ? 'Moving your goti…' : 'No move this time';
    if (mover && two && moveChoices(two, can, mover.tokens) === 1) return 'Moving your goti…';
    if (bothFree) return isDouble(two) ? 'Tap a glowing goti' : DICE_UI.pick;
    return two?.used[0] || two?.used[1] || sentDice[0] || sentDice[1] ? DICE_UI.other : 'Tap a glowing goti';
  }

  // status in a few words, top middle
  let status = '';
  if (playing && lv.turnId) {
    const forPartner = lv.movesFor && lv.movesFor !== lv.turnId;
    if (myTurn) {
      if (two && lv.rolled) status = forPartner && inHand !== null ? `Move one of ${name(lv.movesFor)}'s gotis` : twoStatus();
      else if (!lv.rolled) status = forPartner ? `Your gotis are home · roll for ${name(lv.movesFor)}` : 'Tap the dice to roll';
      else if (lv.movable.length > 1) status = forPartner ? `Move one of ${name(lv.movesFor)}'s gotis` : 'Tap a glowing goti';
      else if (lv.movable.length === 1) status = 'Moving your goti…';
      else status = 'No move this time';
    } else {
      status = forPartner ? `${name(lv.turnId)} is moving for ${name(lv.movesFor)}` : `${name(lv.turnId)}'s turn`;
    }
  }
  const yardGlow = turnSeat && playing ? turnPt(yardOf(turnSeat.color), turns) : null;
  const infoMine = (
    <p className="tinfo-counts">
      {mySeat && <span>{`🎨 You play ${mySeat.color}`}</span>}
      {partnerId && <span>{`🤝 Partner · ${name(partnerId)}`}</span>}
      {mySeat && <span>{`🏠 Home ${mySeat.home} · ⚔️ Kills ${mySeat.kills}`}</span>}
      {lv.mode === 'master' && mySeat && <span>{mySeat.unlocked ? '🔓 Your way home is open' : '🔒 Kill once to open your way home'}</span>}
    </p>
  );
  const tips = two
    ? ['Roll a 6 to bring a goti out', DICE_UI.rules[0], 'Land on someone to send them home and roll again', 'Stars and start squares are safe', DICE_UI.rules[2], DICE_UI.rules[3]]
    : ['Roll a 6 to bring a goti out', 'Land on someone to send them home and roll again', 'Stars and start squares are safe', 'A 6, a kill or a goti home gives another roll; three 6s lose the turn'];

  return (
    <main className={cx('table lu-table', myTurn && 'lu-my-turn', two && 'lu-with-two')} style={{ ['--turn-col' as string]: turnSeat ? LUDO_COLOR_HEX[turnSeat.color] : '#fff' } as CSSProperties}>
      <div className="lu-room" aria-hidden />
      <div ref={stageRef} className="lu-stage">
        <div ref={planeRef} className={cx('lu-plane', `bt-${boardLook}`)} style={{ ['--cell' as string]: `${cell}px` } as CSSProperties}>
          <div className="lu-frame" aria-hidden />
          <LudoBoard turns={turns} inPlay={lv.seats.map((s) => s.color)} />
          {yardGlow && turnSeat && (
            <i className="lu-yard-glow" style={{ left: `${((yardGlow[0] + BOARD_PAD) / BOARD_SPAN) * 100}%`, top: `${((yardGlow[1] + BOARD_PAD) / BOARD_SPAN) * 100}%`, ['--glow' as string]: LUDO_COLOR_HEX[turnSeat.color] } as CSSProperties} />
          )}
          {cell > 0 && (
            <GotiLayer
              spots={spots}
              cell={cell}
              turns={turns}
              last={board.last}
              legal={legal}
              other={other}
              stepOf={two ? stepOf : undefined}
              ghost={ghost}
              styleOf={styleOf}
              mine={mover && myTurn ? [mover.color] : mySeat ? [mySeat.color] : []}
              onPick={pick}
              onPoint={setPoint}
              onKill={onKill}
              onHome={onHome}
              you={mySeat?.color ?? null}
            />
          )}
        </div>
        {lv.seats.map((s) => {
          const p = view.players.find((x) => x.id === s.playerId);
          const gone = view.leftPlayers.find((x) => x.id === s.playerId);
          return (
            <LudoSeatCorner
              key={s.playerId}
              seat={s}
              player={p}
              goneName={gone?.name}
              lv={lv}
              corner={cornerOf(s.color, turns)}
              turn={playing && s.playerId === lv.turnId}
              mine={s.playerId === view.meId}
              team={teamOf(s.playerId)}
              partner={s.playerId === partnerId}
              bubble={bubbleOf(s.playerId)}
              turnEndsAt={s.playerId === lv.turnId ? turnEndsAt : null}
              turnSec={view.config.turnSec}
              onTap={p && p.id !== view.meId ? () => setTarget(p.id) : undefined}
              gotiStyle={styleOf(s.color)}
            />
          );
        })}
        {playing && (
          <div className="lu-dice-spot lu-dice-fixed">
            <DiceDock color={turnSeat?.color ?? null} gotiStyle={turnSeat ? styleOf(turnSeat.color) : 'classic'} who={name(lv.turnId)} mine={myTurn} live={canRoll} two={!!two}>
              {two ? (
                <TwoDice
                  two={two}
                  rolled={lv.rolled}
                  shown={two.dice ?? lastTwo.current}
                  rollSeq={lv.rollSeq}
                  skin={diceLook}
                  live={canRoll}
                  rolling={rolling}
                  onRoll={roll}
                  inHand={bothFree && isDouble(two) ? null : inHand}
                  sent={sentDice}
                  onDie={bothFree && !isDouble(two) ? (d) => setDie({ seq: lv.rollSeq, die: d }) : undefined}
                  label={canRoll ? 'Tap to roll' : undefined}
                />
              ) : (
                <Dice value={lv.dice} rollSeq={lv.rollSeq} skin={diceLook} live={canRoll} rolling={rolling} onRoll={roll} label={canRoll ? 'Tap to roll' : undefined} />
              )}
            </DiceDock>
          </div>
        )}
        {banner && <LudoBanner banner={banner} />}
      </div>

      <header className="topbar">
        <TableInfo view={view} notes={notes} mine={infoMine} tips={tips} />
        {lv.endsAt && playing && <LudoClock endsAt={lv.endsAt} />}
        {status && (
          <span key={status} className={cx('lu-status', myTurn && 'mine')} role="status">
            {status}
          </span>
        )}
        <span className="grow" />
        <div className="topbar-actions">
          {isHost && view.watchRequests.length > 0 && (
            <button className="icon-btn req-btn" aria-label={`${view.watchRequests.length} people want to watch`} onClick={() => setPanel('requests')}>
              👀<span className="req-dot">{view.watchRequests.length}</span>
            </button>
          )}
          <LiveVoiceButtons view={view} onToast={actions.toast} />
          <QuickChat onSend={actions.chat} view={view} />
          <button className="icon-btn" aria-label="Board, gotis and dice looks" onClick={() => setLooksOpen(true)}>
            🎨
          </button>
          <button className="icon-btn" aria-label="Game menu" onClick={() => setPanel('menu')}>
            ⋯
          </button>
        </div>
      </header>
      <LiveVoiceNotice />
      {mySeat && <YouAreBanner on={playing} color={GOTI_HEX[mySeat.color]} name={colorName(mySeat.color)} icon={<MiniGoti color={mySeat.color} style={styleOf(mySeat.color)} />} />}
      {watching && <p className="lu-watch-note">{watchNoteFor(view, "👀 Watching · you'll play next game")}</p>}

      {overReady && !overSeen && <LudoOver view={view} lv={lv} styleOf={styleOf} onNext={() => setOverSeen(true)} />}
      {view.phase === 'over' && overSeen && (
        <GameOver view={view} onLobby={actions.toLobby} onRematch={isHost ? actions.rematch : undefined} startLevel={startLevel.current} />
      )}
      {levelUp !== null && overSeen && <LevelUp level={levelUp} from={startLevel.current} onClose={() => setLevelUp(null)} />}
      {looksOpen && <LudoLooksSheet level={level} host={isHost} onClose={() => setLooksOpen(false)} />}
      {target && view.players.find((p) => p.id === target) && (
        <SeatSheet player={view.players.find((p) => p.id === target)!} auth={auth} onThrow={(i) => void actions.throwAt(target, i)} onClose={() => setTarget(null)} />
      )}
      <LudoMenus view={view} actions={actions} panel={panel} setPanel={setPanel} />
      {fxLayer}
    </main>
  );
}

/** how long a move plays on the board: the hops, the landing squash, knocked gotis flying home (as in Gotis.tsx) */
function ludoMoveMs(from: number, to: number, kills: number): number {
  const n = Math.max(1, from < 0 ? 1 : to - from);
  const hops = (from < 0 ? 420 : Math.min(190, 1500 / n)) * n;
  return hops + (kills ? 120 + (kills - 1) * 90 + 720 : 300);
}
