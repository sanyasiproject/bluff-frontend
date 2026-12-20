// The Hissa table: player cards on the left rail, the strip on a walnut-framed felt with the baskets tally under it, the cut or pick panel on the right
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-hissa.css';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { confettiAt } from '../../lib/motion';
import { useOverHold } from '../../lib/overHold';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import type { HissaMoveInput, HissaView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { TEAM_COLORS, TEAM_MARKS, TEAM_NAMES } from '../mindkit/sides';
import { forYou, knifePieces, logLines, PILE_COLORS, PILE_NAMES, pieceShort, scoreWith } from './logic';
import { HissaBoard, HissaTally, type BoardMode } from './Parts';
import { hissaSfx } from './sounds';

export function HissaTable(props: TableProps) {
  const hv = props.view.plugged?.kind === 'hissa' ? props.view.plugged.hissa : null;
  if (!hv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Laying out the market…</p>
      </main>
    );
  }
  return <HissaInner {...props} hv={hv} />;
}

const pts = (n: number) => (n === 1 || n === -1 ? `${n} point` : `${n} points`);

function HissaInner({ view, actions, bubbles, auth, notes = [], hv }: TableProps & { hv: HissaView }) {
  const order = useSeatOrder(view, hv.seats);
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, bubbleOf, show } = base;
  // 2v2 (hv.teams set): seats 0 & 2 against 1 & 3, coloured by team; only teams score
  const teams = !!hv.teams;
  const teamOf = (id: string | null | undefined) => (teams ? Math.max(0, hv.seats.indexOf(id ?? '')) % 2 : -1);
  const colorOf = (id: string | null | undefined) => (teams ? TEAM_COLORS[teamOf(id)] : base.colorOf(id));
  // 2v2: the winning team, or 2 for a tie
  const winTeam = teams && view.winnerIds.length ? (hv.teams!.every((tm) => tm.some((id) => view.winnerIds.includes(id))) ? 2 : teamOf(view.winnerIds[0])) : -1;
  const [busy, setBusy] = useState(false);
  const [knives, setKnives] = useState<number[]>([]);
  const [piles, setPiles] = useState<number[]>([]);
  const [pile, setPile] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const boardRef = useRef<HTMLDivElement>(null);
  const turnEndsAt = useTurnEndsAt(view);
  const overReady = useOverHold(view, false);
  const isOut = (id: string) => hv.out.includes(id) || view.leftPlayers.some((p) => p.id === id);
  const myTurn = playing && hv.turnId === view.meId && !!me && !isOut(view.meId);
  const live = myTurn && !busy;
  const k = hv.seats.filter((id) => !hv.out.includes(id)).length;
  const cutting = live && hv.phase === 'cut';
  const choosing = live && hv.phase === 'choose';
  const mode: BoardMode = cutting ? (hv.split === 'free' ? 'cutFree' : 'cutStrip') : choosing ? 'choose' : 'watch';
  const people = [...view.players, ...view.leftPlayers];
  const leftIds = view.leftPlayers.map((p) => p.id);
  const plain = (id: string) => people.find((p) => p.id === id)?.name ?? '?';

  // a new step: my drafts start empty
  useEffect(() => {
    setKnives([]);
    setPiles(hv.tiles.map(() => -1));
    setPile(0);
    setPick(null);
  }, [hv.round, hv.phase, hv.turnId]);

  // the log and the sounds follow each change
  const prev = useRef<HissaView | null>(null);
  useEffect(() => {
    const was = prev.current;
    prev.current = hv;
    const lines = logLines(was, hv, name);
    if (lines.length) setLog((l) => [...lines.reverse(), ...l].slice(0, 4));
    if (!was) return;
    if (hv.round !== was.round && hv.phase === 'cut') hissaSfx.deal();
    if (hv.pieces && !was.pieces) hissaSfx.cut();
    if (hv.taken.filter(Boolean).length > (was.round === hv.round ? was.taken.filter(Boolean).length : 0)) hissaSfx.take();
    const mine = (hv.scores[view.meId] ?? 0) - (was.scores[view.meId] ?? 0);
    const whom = teams ? 'your team' : 'you';
    if (mine !== 0 && me && hv.round === was.round) show({ text: mine > 0 ? `🧺 +${mine} for ${whom}` : `${mine} for ${whom}`, sub: 'Majorities moved', tone: mine > 0 ? 'gold' : 'red' }, 300, 1300);
    const last = hv.last;
    if (last && last.auto && last.playerId === view.meId && last.seq !== was.last?.seq) actions.toast(last.type === 'cut' ? "⏰ Time's up: a cut was made for you" : "⏰ Time's up: a piece was taken for you");
  }, [hv.moves, hv.round, hv.phase]);

  // my turn: a short banner
  useEffect(() => {
    if (!myTurn) return;
    sfx.turn();
    if (hv.phase === 'cut') show({ text: 'Your cut 🔪', sub: hv.split === 'free' ? `Sort the tiles into ${k} piles` : `Drop ${k - 1 === 1 ? '1 knife' : `${k - 1} knives`} in the gaps`, tone: 'good' }, 400, 1500);
    else show({ text: 'Your pick', sub: 'Tap a glowing piece, then Take', tone: 'good' }, 400, 1500);
  }, [myTurn, hv.phase, hv.round]);

  // someone left: their baskets stay
  const outSeen = useRef(hv.out.length);
  useEffect(() => {
    const fresh = hv.out.slice(outSeen.current);
    outSeen.current = hv.out.length;
    if (!fresh.length || view.phase === 'over') return;
    show({ text: `${name(fresh[fresh.length - 1])} left the market`, sub: 'Their baskets still count for majorities', tone: 'info' }, 300, 1900);
  }, [hv.out.length]);

  // the end: a fanfare, and confetti when I win
  useEffect(() => {
    if (view.phase !== 'over' || view.stopped) return;
    const top = view.winnerIds;
    const iWon = top.includes(view.meId);
    tm.later(() => hissaSfx.win(), 500);
    if (iWon) tm.later(() => confettiAt(boardRef.current, { count: 70, spread: 1.1 }), 600);
    const w = top[0];
    if (w && teams) show({ text: winTeam === 2 ? 'Tie 🤝' : iWon ? 'Your team wins! 🧺' : `${TEAM_NAMES[teamOf(w)]} wins`, sub: pts(hv.scores[w] ?? 0), tone: iWon ? 'gold' : 'info' }, 500, 1900);
    else if (w) show({ text: iWon ? (top.length > 1 ? 'You share the win! 🧺' : 'The market is yours! 🧺') : `${name(w)} wins`, sub: pts(hv.scores[w] ?? 0), tone: iWon ? 'gold' : 'info' }, 500, 1900);
  }, [view.phase]);

  const send = async (move: HissaMoveInput) => {
    setBusy(true);
    const ok = await actions.gameMove({ kind: 'hissa', move });
    setBusy(false);
    if (!ok) hissaSfx.nope();
  };
  const onGap = (g: number) => {
    if (!cutting || hv.split !== 'strip') return;
    unlockSpeech();
    if (knives.includes(g)) return setKnives(knives.filter((x) => x !== g));
    if (knives.length >= k - 1) {
      hissaSfx.nope();
      return actions.toast('All your knives are down: tap one to lift it');
    }
    hissaSfx.knife();
    setKnives([...knives, g].sort((a, b) => a - b));
  };
  const onTile = (i: number) => {
    if (!cutting || hv.split !== 'free') return;
    unlockSpeech();
    hissaSfx.knife();
    setPiles((ps) => ps.map((p, j) => (j === i ? (p === pile ? -1 : pile) : p)));
  };
  const onPiece = (p: number) => {
    if (!choosing || hv.taken[p] !== null) return;
    unlockSpeech();
    hissaSfx.knife();
    setPick((x) => (x === p ? null : p));
  };
  const restTo = () => setPiles((ps) => ps.map((p) => (p < 0 ? pile : p)));
  const pileSets = Array.from({ length: k }, (_, j) => piles.flatMap((p, i) => (p === j ? [i] : [])));
  const unplaced = piles.filter((p) => p < 0).length;
  const emptyPile = pileSets.findIndex((s) => s.length === 0);
  const cutReady = hv.split === 'strip' ? knives.length === k - 1 : unplaced === 0 && emptyPile < 0;
  const onCut = () => {
    if (!cutting || !cutReady) return;
    void send(hv.split === 'strip' ? { type: 'cut', knives } : { type: 'split', pieces: pileSets });
  };
  const onTake = () => {
    if (!choosing || pick === null) return;
    void send({ type: 'take', piece: pick });
  };

  // what my pick (or each draft piece) would give me
  const pickTiles = pick !== null && hv.pieces ? hv.pieces[pick].map((t) => hv.tiles[t]) : [];
  const gain = pick !== null ? scoreWith(hv, view.meId, pickTiles) : null;
  const draft = cutting ? (hv.split === 'strip' ? knifePieces(hv.tiles.length, knives) : pileSets) : [];

  let status = '';
  if (playing && hv.turnId) {
    const who = hv.turnId === view.meId ? null : name(hv.turnId);
    if (hv.phase === 'cut') status = who ? `${who} is cutting the strip` : busy ? 'Cutting…' : hv.split === 'free' ? `Sort the tiles into ${k} piles, then Cut` : `Drop ${k - 1 === 1 ? '1 knife' : `${k - 1} knives`} in the gaps (${knives.length}/${k - 1})`;
    else status = who ? `${who} is choosing a piece` : busy ? 'Taking…' : pick !== null ? 'Tap Take to take this piece' : 'Your pick: tap a glowing piece';
  } else if (playing && hv.phase === 'choose') status = `Round ${hv.round} shared out`;
  const myScore = hv.scores[view.meId] ?? 0;
  const myTeam = teams && hv.seats.includes(view.meId) ? teamOf(view.meId) : -1;
  const infoMine = me && (
    <div className="hs-info">
      <p className="tinfo-counts">
        <span>{`🔪 Round ${hv.round} of ${hv.rounds}`}</span>
        <span>{myTeam >= 0 ? `${TEAM_MARKS[myTeam]} Your team has ${pts(myScore)}` : `🧺 You have ${pts(myScore)}`}</span>
      </p>
    </div>
  );
  const tips = teams
    ? ['Your team pools its baskets: majorities count you both', 'A good your partner already leads needs no more baskets', 'Cut so the last piece still helps your team', 'A spoiled tile costs your team 2']
    : ['The most baskets of a good scores 6, the next most 3', 'Cut so the piece left for you is still worth having', 'A spoiled tile costs 2: hide it next to something good', 'Watch which goods your rivals are collecting'];
  const placeOf = (id: string) => hv.places[id] ?? 1 + order.filter((x) => (hv.scores[x] ?? 0) > (hv.scores[id] ?? 0)).length;
  const overLine = (id: string) => (leftIds.includes(id) || isOut(id) ? `👋 Left · ${pts(hv.scores[id] ?? 0)}` : teams ? `${TEAM_MARKS[teamOf(id)]} ${pts(hv.scores[id] ?? 0)}` : pts(hv.scores[id] ?? 0));
  const pieceOwnerText = (id: string) => {
    if (!hv.pieces) return null;
    const i = hv.taken.indexOf(id);
    return i >= 0 ? pieceShort(hv.pieces[i].map((t) => hv.tiles[t])) : null;
  };

  return (
    <main className={cx('table lu-table pt-table pr-wide hs-table', myTurn && 'pt-my-turn')} style={{ ['--turn-col' as string]: hv.turnId ? colorOf(hv.turnId) : '#fff' } as CSSProperties}>
      <div className="lu-room hs-room" aria-hidden />
      <div className="pr-rail pr-left hs-seats" data-n={order.length}>
        {order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const out = isOut(id);
          const score = hv.scores[id] ?? 0;
          const got = pieceOwnerText(id);
          return (
            <div key={id} className="pr-slot">
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={playing && id === hv.turnId}
                mine={id === view.meId}
                out={out}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={score}
                bigKey={score}
                label={out ? 'out' : teams ? `${TEAM_MARKS[teamOf(id)]} team ${Math.abs(score) === 1 ? 'point' : 'points'}` : Math.abs(score) === 1 ? 'point' : 'points'}
                turnText={hv.phase === 'cut' ? 'Cutting' : 'Choosing'}
                myTurnText={hv.phase === 'cut' ? 'Cut!' : 'Pick!'}
                skin="hs-seat"
              >
                {out ? <span className="hs-row out">👋 Left</span> : id === hv.cutter && !hv.over ? <span className="hs-row cutter">🔪 Cutter</span> : got ? <span className="hs-row got">{got}</span> : null}
              </RailSeat>
            </div>
          );
        })}
      </div>
      <div ref={boardRef} className="hs-center">
        <HissaBoard v={hv} mode={mode} knives={knives} piles={piles} pick={pick} colorOf={colorOf} name={name} onGap={onGap} onTile={onTile} onPiece={onPiece} />
        <HissaTally v={hv} colorOf={colorOf} initial={(id) => (Array.from(plain(id))[0] ?? '?').toUpperCase()} />
      </div>
      <div className="pr-rail pr-right hs-side">
        <div className="hs-panel">
          <p className="hs-round">{`Round ${hv.round} of ${hv.rounds} · majorities 6 / 3`}</p>
          {cutting && hv.split === 'free' && (
            <div className="hs-pilebar" role="group" aria-label="Pick a pile, then tap tiles">
              {pileSets.map((s, j) => (
                <button key={j} className={cx('hs-pilechip', pile === j && 'on')} style={{ '--pile': PILE_COLORS[j] } as CSSProperties} aria-pressed={pile === j} aria-label={`Pile ${PILE_NAMES[j]}, ${s.length} tiles`} onClick={() => setPile(j)}>
                  <b>{PILE_NAMES[j]}</b>
                  <small>{s.length}</small>
                </button>
              ))}
              {unplaced > 0 && (
                <button className="hs-rest" onClick={restTo}>{`Rest to ${PILE_NAMES[pile]}`}</button>
              )}
            </div>
          )}
          {cutting && draft.length > 0 && (
            <ul className="hs-draft" aria-label="Your pieces so far">
              {draft.map((p, j) => (
                <li key={j}>{p.length ? pieceShort(p.map((t) => hv.tiles[t])) : '–'}</li>
              ))}
            </ul>
          )}
          {choosing && (
            <p className={cx('hs-gain', !gain && 'none')}>{gain ? `${pieceShort(pickTiles)} · ${forYou(gain.after - gain.now, teams)}` : 'Tap a glowing piece'}</p>
          )}
          {!myTurn && (
            <ul className="hs-log" aria-label="What happened">
              {log.slice(0, 3).map((l, i) => (
                <li key={`${l}${i}`}>{l}</li>
              ))}
            </ul>
          )}
          {myTurn && (
            <button className="btn primary hs-act" disabled={busy || (hv.phase === 'cut' ? !cutReady : pick === null)} onClick={hv.phase === 'cut' ? onCut : onTake}>
              {hv.phase === 'cut' ? (hv.split === 'strip' ? `Cut ${knives.length}/${k - 1}` : unplaced > 0 ? `${unplaced} to place` : emptyPile >= 0 ? `Pile ${PILE_NAMES[emptyPile]} is empty` : 'Cut') : 'Take'}
            </button>
          )}
        </div>
      </div>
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
        leaveWhat={teams ? 'Your baskets stay with your team; your partner plays on alone' : 'Your baskets stay but you take no more pieces'}
        kickWhat={teams ? 'Their baskets stay with their team; their partner plays on alone' : 'Their baskets stay but they take no more pieces'}
        watchNote="👀 Watching · you'll play next game"
        youAre={myTeam >= 0 ? { color: TEAM_COLORS[myTeam], name: TEAM_NAMES[myTeam] } : undefined}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={colorOf} line={overLine} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && (
                <div className="hs-over-recap">
                  {winTeam >= 0 && <p className="hs-over-team">{winTeam === 2 ? '🤝 Tie' : `🏆 ${TEAM_NAMES[winTeam]} wins`}</p>}
                  <HissaTally v={hv} colorOf={colorOf} initial={(id) => (Array.from(plain(id))[0] ?? '?').toUpperCase()} />
                </div>
              )}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
