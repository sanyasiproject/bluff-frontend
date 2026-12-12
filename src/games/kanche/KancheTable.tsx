// The Kanche Jhatka table: drop a marble on an edge, tilt the tray, lock groups of your colour; player cards on the rails
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-kanche.css';
import '../../styles/land-kanche-table.css';
import '../../styles/land-kanche-over.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { reducedMotion } from '../../lib/motion';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import { kancheFreeEdges, KANCHE_EMPTY, type KancheDir, type KancheView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { useOverHold } from '../../lib/overHold';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat, railOf } from '../turnkit/RailSeat';
import { Flyers, GiftChips, KancheRecap, MiniMarble, RoundMeter, SeatRows, TiltHandles, type Flyer } from './KancheParts';
import { KancheTray, type TrayRoll } from './KancheTray';
import { DIR_ARROW, droppedAt, giftsOf, kancheColourName, lockedOf, marbleLooks, previewTilt } from './lib';
import { kancheSfx } from './sounds';

const KEY_DIR: Record<string, KancheDir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

export function KancheTable(props: TableProps) {
  const kv = props.view.plugged?.kind === 'kanche' ? props.view.plugged.kanche : null;
  if (!kv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Filling the tray…</p>
      </main>
    );
  }
  return <KancheInner {...props} kv={kv} />;
}

function KancheInner({ view, actions, bubbles, auth, notes = [], kv }: TableProps & { kv: KancheView }) {
  const order = useSeatOrder(view, kv.seats);
  // cleared on unmount, so no sound or effect fires after leaving
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, colorOf, cornerOf, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<KancheDir | null>(null);
  const [lean, setLean] = useState<KancheDir | null>(null);
  const [repick, setRepick] = useState(false);
  const [roll, setRoll] = useState<TrayRoll | null>(null);
  const [flyers, setFlyers] = useState<Flyer[]>([]);
  const turnEndsAt = useTurnEndsAt(view);
  // the podium waits for the last tilt's points to fly home
  const overReady = useOverHold(view, flyers.length > 0);
  const myTurn = playing && kv.turnId === view.meId && !!me;
  const people = [...view.players, ...view.leftPlayers];
  const colourOf = (id: string) => kv.seats.indexOf(id);
  const mine = colourOf(view.meId);
  // each colour's marble look, as its player picked it (everyone sees it)
  const looks = marbleLooks(view.players, kv.seats);
  const n = kv.size * kv.size;
  const locked = useMemo(() => lockedOf(n, kv.locked), [n, kv.locked]);
  // the marble placed this turn sits in its cell (drawn even if the server keeps it apart)
  const cells = useMemo(() => {
    if (kv.placed === null || kv.cells[kv.placed] !== KANCHE_EMPTY || !kv.turnId) return kv.cells;
    const out = [...kv.cells];
    out[kv.placed] = colourOf(kv.turnId);
    return out;
  }, [kv.cells, kv.placed, kv.turnId]);
  const free = useMemo(() => kancheFreeEdges(cells, kv.size), [cells, kv.size]);
  const needPlace = myTurn && kv.placed === null && kv.step === 'place' && free.length > 0;
  const canTilt = myTurn && !busy && !repick && (kv.placed !== null || kv.step === 'tilt');
  const edges = useMemo(() => new Set(myTurn && !busy && (needPlace || repick) ? free : []), [myTurn, busy, needPlace, repick, free]);
  const khatra = useMemo(() => new Set(kv.glow ? kv.khatra : []), [kv.glow, kv.khatra]);
  const shown = canTilt ? (lean ?? pick) : null;
  const ghost = useMemo(() => (kv.preview && shown ? previewTilt(cells, locked, kv.size, shown, kv.lockSize, kv.grow) : null), [kv.preview, shown, cells, locked, kv.size, kv.lockSize, kv.grow]);
  const lastRound = kv.round >= kv.supply;
  const gifts = giftsOf(ghost, mine);
  const ownLock = ghost ? (ghost.byColour[mine] ?? 0) : 0;
  const lastDrop = useMemo(() => (kv.last ? droppedAt(kv.last.placed, kv.last.moves) : null), [kv.last?.seq]);

  // a new turn: forget the picked arrow and the re-pick
  useEffect(() => {
    setPick(null);
    setLean(null);
    setRepick(false);
    if (myTurn) sfx.turn();
  }, [kv.turnId, kv.last?.seq, myTurn]);

  // each tilt: replay the rolls, then the locks (gold pulse, banner, points flying to the chips)
  const lastSeq = useRef(kv.last?.seq ?? null);
  useEffect(() => {
    const last = kv.last;
    if (!last || last.seq === lastSeq.current) return;
    lastSeq.current = last.seq;
    setRoll({ seq: last.seq, moves: last.moves, locked: last.locked, dir: last.dir });
    kancheSfx.roll(last.moves.length);
    if (!last.locked.length) return;
    const tilter = colourOf(last.playerId);
    const byColour: Record<number, number[]> = {};
    for (const i of last.locked) (byColour[kv.cells[i]] ??= []).push(i);
    const own = byColour[tilter]?.length ?? 0;
    const gifts = Object.entries(last.gifts).filter(([, k]) => k > 0);
    if (own) kancheSfx.lock();
    if (gifts.length) kancheSfx.gift();
    navigator.vibrate?.(own ? [30, 40, 60] : [60]);
    const giftLine = gifts.map(([to]) => `GIFT! (${name(last.playerId)} se ${name(to)} ko)`).join(' · ');
    if (own) show({ text: `JAM GAYA! +${own}`, sub: giftLine || (last.playerId === view.meId ? undefined : name(last.playerId)), tone: 'gold' }, 380, 2000);
    else if (giftLine) show({ text: giftLine, tone: last.playerId === view.meId ? 'red' : 'info' }, 380, 2000);
    if (reducedMotion()) return;
    const fly: Flyer[] = Object.entries(byColour).map(([c, at]) => {
      const owner = kv.seats[Number(c)] ?? last.playerId;
      const x = (at.reduce((a, i) => a + (i % kv.size), 0) / at.length + 0.5) * (100 / kv.size);
      const y = (at.reduce((a, i) => a + Math.floor(i / kv.size), 0) / at.length + 0.5) * (100 / kv.size);
      return { key: `${last.seq}-${c}`, n: at.length, colour: Number(c), x, y, side: railOf(cornerOf(owner)) };
    });
    tm.later(() => setFlyers(fly), 620);
    tm.later(() => setFlyers([]), 2000);
  }, [kv.last?.seq]);

  // the last round starts: once
  const lastRoundSeen = useRef(lastRound);
  useEffect(() => {
    if (!playing || !lastRound || lastRoundSeen.current) return;
    lastRoundSeen.current = true;
    kancheSfx.lastRound();
    show({ text: 'Aakhri Chakkar!', sub: 'Last round', tone: 'gold' }, 900);
  }, [lastRound, playing]);

  const send = async (move: Parameters<typeof actions.gameMove>[0]) => {
    setBusy(true);
    await actions.gameMove(move);
    setBusy(false);
  };
  const place = (cell: number) => {
    if (!myTurn || busy) return;
    if (!free.includes(cell)) {
      if (cell === kv.placed) setRepick(false);
      else if (needPlace || repick) actions.toast('Drop it on an empty edge cell');
      return;
    }
    unlockSpeech();
    kancheSfx.drop();
    setRepick(false);
    setPick(null);
    void send({ kind: 'kanche', move: { type: 'place', cell } });
  };
  const tilt = (dir: KancheDir) => {
    if (!canTilt) {
      if (needPlace) actions.toast('Place a marble first');
      return;
    }
    setPick(null);
    setLean(null);
    void send({ kind: 'kanche', move: { type: 'tilt', dir } });
  };
  const tapArrow = (dir: KancheDir) => (pick === dir ? tilt(dir) : canTilt ? setPick(dir) : tilt(dir));

  // laptops: arrow keys pick, Enter or Space tilts
  useEffect(() => {
    if (!myTurn) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      const d = KEY_DIR[e.key];
      if (d) {
        e.preventDefault();
        tapArrow(d);
      } else if ((e.key === 'Enter' || e.key === ' ') && pick) {
        e.preventDefault();
        tilt(pick);
      } else if (e.key === 'Escape' && pick) setPick(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  let status = '';
  if (playing && kv.turnId) {
    if (!myTurn) status = `${name(kv.turnId)}'s turn`;
    else if (repick) status = 'Tap another edge cell';
    else if (needPlace) status = 'Drop a kancha on an edge';
    else if (shown && gifts.length) status = `🎁 Gift: ${kancheColourName(gifts[0][0])} +${gifts[0][1]}`;
    else if (shown && ownLock) status = `🔒 You lock +${ownLock}`;
    else if (lean) status = `Let go to tilt ${DIR_ARROW[lean]}`;
    else if (pick) status = `Tap ✓ Tilt ${DIR_ARROW[pick]} to roll`;
    else status = 'Swipe the tray or tap an arrow';
  }
  const myScore = kv.score[view.meId] ?? 0;
  const infoMine = me && (
    <div className="kc-info">
      <p className="tinfo-counts">
        <span>{`🔒 ${myScore} locked · 🔮 ${kv.left[view.meId] ?? 0} left`}</span>
        <span>{`🎁 ${kv.gifted[view.meId] ?? 0} from gifts · 💨 ${kv.lost[view.meId] ?? 0} lost`}</span>
        <span>{`${kv.lockSize} touching lock · ${kv.grow === 'pair' ? 'Pair' : 'Touch'} grow`}</span>
      </p>
    </div>
  );
  const tips = ['Drop on an edge, then tilt: every loose marble rolls', `${kv.lockSize} of one colour touching side by side lock for good`, 'Your tilt can lock other colours too: a gift for them', 'Orange glow (khatra): one tilt from locking'];
  const winner = kv.winner;
  const placeOf = (id: string) => kv.places?.[id] ?? (id === winner ? 1 : 2);
  const overLine = (id: string) => `${kv.score[id] ?? 0} locked`;
  const king = winner ?? order.find((id) => kv.places?.[id] === 1) ?? null;
  const ranking = [...order].sort((a, b) => placeOf(a) - placeOf(b));
  const warn = shown && gifts.length ? 'kc-warn-gift' : shown && ownLock ? 'kc-warn-lock' : '';
  return (
    <main className={cx('table lu-table pt-table pr-wide kc-table', myTurn && 'pt-my-turn', lastRound && 'kc-last', myTurn && warn, needPlace && 'kc-placing')} style={{ ['--turn-col' as string]: kv.turnId ? colorOf(kv.turnId) : '#fff' } as CSSProperties}>
      <div className="lu-room kc-room" aria-hidden />
      <div className="lu-stage pt-stage">
        <div className="lu-plane pt-plane kc-stage">
          <RoundMeter round={kv.round} supply={kv.supply} />
          {ghost && <GiftChips byColour={ghost.byColour} mine={mine} looks={looks} />}
          {me && playing && <TiltHandles pick={canTilt ? (lean ?? pick) : null} live={canTilt} gift={gifts.length > 0} onTap={tapArrow} />}
          <div className="kc-board">
            <KancheTray
              size={kv.size}
              cells={cells}
              locked={locked}
              khatra={khatra}
              placed={kv.placed}
              edges={edges}
              roll={roll}
              ghost={ghost}
              lean={canTilt ? (lean ?? pick) : null}
              over={view.phase === 'over'}
              canSwipe={canTilt}
              onTapCell={place}
              onLean={setLean}
              onSwipe={tilt}
              mine={mine}
              lastDrop={lastDrop}
              looks={looks}
            />
            <Flyers items={flyers} />
          </div>
          {myTurn && kv.placed !== null && !busy && (
            <button className={cx('btn small kc-undo', repick && 'on')} aria-label={repick ? undefined : 'Undo place'} onClick={() => setRepick(!repick)}>
              {repick ? 'Keep it here' : '↩ Undo'}
            </button>
          )}
        </div>
      </div>
      <Rails
        items={order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const score = kv.score[id] ?? 0;
          return {
            id,
            corner: cornerOf(id),
            node: (
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={playing && id === kv.turnId}
                mine={id === view.meId}
                out={kv.gone.includes(id)}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={score}
                bigKey={score}
                label="locked"
                turnText="Tilting"
                chip
                icon={<MiniMarble colour={colourOf(id)} look={looks[colourOf(id)]} />}
              >
                <SeatRows kv={kv} id={id} />
              </RailSeat>
            ),
          };
        })}
      />
      <PartyChrome
        view={view}
        actions={actions}
        auth={auth}
        notes={notes}
        base={base}
        status={status}
        mine={myTurn}
        infoMine={infoMine}
        tips={tips}
        leaveWhat="Your marbles turn grey and stay on the tray"
        kickWhat="Their marbles turn grey and stay on the tray"
        watchNote="👀 Watching · you'll play next game"
        myIcon={<MiniMarble colour={mine} look={looks[mine]} />}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={colorOf} line={overLine} onNext={() => base.setOverSeen(true)}>
              <KancheRecap kv={kv} ranking={ranking} name={name} king={view.stopped ? null : king} looks={looks} />
            </PartyOver>
          )
        }
      />
    </main>
  );
}
