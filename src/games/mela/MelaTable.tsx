// The Mela Maidan table: the fairground in the middle, player cards on the left rail, the stall panel on the right; pick a plot, see what it closes, open a stall
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-mela.css';
import '../../styles/land-mela-ui.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { confettiAt, reducedMotion } from '../../lib/motion';
import { useOverHold } from '../../lib/overHold';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import type { MelaMoveInput, MelaView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { colorName } from '../turnkit/ColorMark';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { TEAM_COLOR_NAMES, TEAM_MARKS, TEAM_NAMES } from '../mindkit/sides';
import { coinsText, melaBoard, melaColorName, melaGrid, melaPaint, melaPlan, plotsText, RULE_LABEL, whyNot } from './geom';
import { MelaMap, type MelaFresh } from './MelaMap';
import { MelaPanel, MelaRecap, StallChip } from './MelaPanel';
import { melaSfx } from './sounds';

export function MelaTable(props: TableProps) {
  const mv = props.view.plugged?.kind === 'mela' ? props.view.plugged.mela : null;
  if (!mv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Setting up the stalls…</p>
      </main>
    );
  }
  return <MelaInner {...props} mv={mv} />;
}

/** one move in words, as the announcer says it */
export function melaMoveLine(mv: MelaView, name: (id: string) => string, meId: string): string {
  const last = mv.last;
  if (!last) return '';
  const mine = last.playerId === meId;
  const who = name(last.playerId);
  if (last.type === 'swap') return mine ? 'You swap and take the first stall' : `${who} swaps and takes the first stall`;
  if (last.type === 'pass' || last.plot === null) return mine ? 'You have no free plot and pass' : `${who} has no free plot and passes`;
  const k = mv.plots[last.plot]?.coin ?? 0;
  return mine ? `You open a stall on a ${k}-coin plot` : `${who} opens a stall on a ${k}-coin plot`;
}

function MelaInner({ view, actions, bubbles, auth, notes = [], mv }: TableProps & { mv: MelaView }) {
  const order = useSeatOrder(view, mv.seats);
  // cleared on unmount, so no sound or effect fires after leaving
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const [log, setLog] = useState<string[]>(() => (mv.last ? [melaMoveLine(mv, name, view.meId)] : []));
  const boardRef = useRef<HTMLDivElement>(null);
  const turnEndsAt = useTurnEndsAt(view);
  const overReady = useOverHold(view, false);
  const people = [...view.players, ...view.leftPlayers];
  const leftIds = view.leftPlayers.map((p) => p.id);
  const isOut = (id: string) => mv.out.includes(id) || leftIds.includes(id);
  const seatOf = (id: string | null | undefined) => mv.seats.indexOf(id ?? '');
  const duo = !!mv.teams;
  const colorOf = (id: string | null | undefined) => melaPaint(duo, seatOf(id));
  // 2v2: teams, each player's own coins, the team result
  const teamOf = (id: string): 0 | 1 | null => (mv.teams ? (mv.teams[0].includes(id) ? 0 : 1) : null);
  const ownOf = (id: string) => mv.ownScores?.[id] ?? mv.scores[id] ?? 0;
  const teamLine = mv.teamScores ? `${TEAM_MARKS[0]} ${mv.teamScores[0]} · ${TEAM_MARKS[1]} ${mv.teamScores[1]}` : '';
  const tie = duo && mv.teams!.every((x) => x.some((id) => mv.winnerIds.includes(id)));
  const wonTeam = mv.winnerIds.length ? teamOf(mv.winnerIds[0]) : null;
  const teamResult = !duo || !mv.winnerIds.length ? '' : tie ? 'Tie' : wonTeam !== null ? `${TEAM_NAMES[wonTeam]} wins` : '';
  const mySeat = seatOf(view.meId);
  const myTurn = playing && !mv.over && mv.turnId === view.meId && mySeat >= 0 && !mv.out.includes(view.meId);
  const live = myTurn && !busy;
  const inPlay = mv.seats.flatMap((id, s) => (isOut(id) ? [] : [s]));
  const { cols, rows } = melaGrid(mv);
  const board = useMemo(() => melaBoard(mv, inPlay), [mv.plots, mv.edges, mv.rule, inPlay.join(), duo]);
  const legal = useMemo(() => (myTurn ? new Set(mv.legal) : null), [myTurn, mv.legal]);
  const plan = useMemo(
    () => (myTurn && pick !== null && legal?.has(pick) ? melaPlan(mv.plots, board.nb, mv.rule, mySeat, inPlay, pick, duo) : null),
    [myTurn, pick, legal, mv.plots, board, mv.rule, mySeat, inPlay.join(), duo],
  );
  const free = mv.plots.filter((p) => p.owner < 0).length;
  const last = mv.last;
  const fresh: MelaFresh | null = last && last.type !== 'pass' && last.plot !== null ? { plot: last.plot, seq: last.seq, swap: last.type === 'swap' } : null;

  // a new turn: nothing picked
  useEffect(() => setPick(null), [mv.turnId, mv.moves]);

  // each move: a knock and a coin for a stall, a whoosh for a swap, a hum for a skipped turn; the log gets a line
  const seen = useRef(mv.last?.seq ?? 0);
  useEffect(() => {
    if (!last || last.seq === seen.current) return;
    seen.current = last.seq;
    const mine = last.playerId === view.meId;
    setLog((l) => [melaMoveLine(mv, name, view.meId), ...l].slice(0, 3));
    if (last.type === 'place' && last.plot !== null) melaSfx.stall(mv.plots[last.plot]?.coin ?? 1);
    else if (last.type === 'swap') {
      melaSfx.swap();
      if (!mine && me) show({ text: `${name(last.playerId)} swapped!`, sub: 'Your first stall is theirs now. Your turn again', tone: 'info' }, 150, 1900);
    } else {
      melaSfx.pass();
      if (mine) show({ text: 'No open plot for you', sub: 'Your turn was skipped', tone: 'info' }, 150, 1700);
    }
    if (last.auto && mine && last.type !== 'pass') actions.toast("⏰ Time's up: a stall was placed for you");
    if (!mine) navigator.vibrate?.(15);
  }, [last?.seq]);

  // my turn: a short banner
  useEffect(() => {
    if (!myTurn) return;
    sfx.turn();
    show({ text: 'Your turn', sub: mv.canSwap ? 'Place a stall, or swap for their first one' : 'Tap a glowing plot', tone: 'good' }, 350, 1400);
  }, [myTurn, mv.moves]);

  // someone left: their stalls stay but they place no more
  const outSeen = useRef(mv.out.length);
  useEffect(() => {
    const gone = mv.out.slice(outSeen.current);
    outSeen.current = mv.out.length;
    if (!gone.length || view.phase === 'over') return;
    show({ text: `${name(gone[gone.length - 1])} left the fair`, sub: 'Their stalls stay but they place no more', tone: 'info' }, 300, 1900);
  }, [mv.out.length]);

  // the end: bells, and confetti over the fair when I win
  useEffect(() => {
    if (view.phase !== 'over' || view.stopped) return;
    const top = view.winnerIds;
    const iWon = top.includes(view.meId);
    tm.later(() => melaSfx.win(), 500);
    if (iWon && !reducedMotion()) tm.later(() => confettiAt(boardRef.current, { count: 70, spread: 1.1 }), 600);
    const w = top[0];
    if (w && teamResult) show({ text: teamResult, sub: teamLine, tone: iWon ? 'gold' : 'info' }, 500, 1900);
    else if (w) show({ text: iWon ? (top.length > 1 ? 'You share the win! 🎪' : 'The fair is yours! 🎪') : `${name(w)} wins`, sub: coinsText(mv.scores[w] ?? 0), tone: iWon ? 'gold' : 'info' }, 500, 1900);
  }, [view.phase]);

  const send = async (move: MelaMoveInput) => {
    setBusy(true);
    const ok = await actions.gameMove({ kind: 'mela', move });
    setBusy(false);
    if (!ok) melaSfx.nope();
  };
  const onTap = (i: number) => {
    if (!live) return;
    unlockSpeech();
    if (!legal?.has(i)) {
      melaSfx.nope();
      return actions.toast(whyNot(mv.plots, mv.rule, mySeat, i));
    }
    if (pick === i) return void send({ type: 'place', plot: i });
    melaSfx.pick();
    setPick(i);
  };
  const onPlace = () => {
    if (live && plan) void send({ type: 'place', plot: plan.plot });
  };
  const onSwap = () => {
    if (live && mv.canSwap) void send({ type: 'swap' });
  };

  const whose = (seat: number) => (mv.seats[seat] === view.meId ? 'your' : `${name(mv.seats[seat])}'s`);
  const stallsOf = (id: string) => mv.plots.filter((p) => p.owner === seatOf(id)).length;
  const turnName = mv.turnId ? name(mv.turnId) : '';
  let status = '';
  if (playing && mv.turnId && !mv.over) {
    if (myTurn) status = busy ? 'Placing…' : pick !== null ? 'Tap it again or press Open stall' : mv.canSwap ? 'Your turn: place a stall or swap' : 'Your turn: tap a glowing plot';
    else status = `${turnName} is choosing a plot`;
  }
  const waiting = playing && mv.turnId && !myTurn ? `${turnName} is choosing a plot` : view.phase === 'over' ? 'Game over' : '';
  const myScore = ownOf(view.meId);
  const infoMine = me && (
    <div className="ml-info">
      <p className="tinfo-counts">
        <span>{`🎪 Rule: ${RULE_LABEL[mv.rule]}`}</span>
        <span>{`🪙 You have ${coinsText(myScore)}`}</span>
        <span>{`🏪 ${plotsText(free)} free`}</span>
      </p>
    </div>
  );
  const tips = [
    'Plots joined by a path touch',
    'A rich plot next to many open plots is worth taking early',
    'Closing plots to rivals can matter more than a big coin',
    'Dark plots are closed to everyone: forget them',
  ];
  const rankOf = (id: string) => 1 + order.filter((x) => (mv.scores[x] ?? 0) > (mv.scores[id] ?? 0)).length;
  const placeOf = (id: string) => mv.places[id] ?? rankOf(id);
  const overLine = (id: string) => (isOut(id) ? `👋 Left · ${coinsText(ownOf(id))}` : coinsText(ownOf(id)));
  const myName = duo && mySeat >= 0 ? TEAM_COLOR_NAMES[mySeat % 2] : (melaColorName(mySeat) ?? colorName(colorOf(view.meId)));

  return (
    <main className={cx('table lu-table pt-table pr-wide ml-table', myTurn && 'pt-my-turn')} style={{ ['--turn-col' as string]: mv.turnId ? colorOf(mv.turnId) : '#fff' } as CSSProperties}>
      <div className="lu-room ml-room" aria-hidden />
      <div ref={boardRef} className="ml-stage">
        <MelaMap
          plots={mv.plots}
          edges={mv.edges}
          cols={cols}
          rows={rows}
          open={board.open}
          legal={legal}
          live={live}
          pick={pick}
          closes={plan?.closes}
          fresh={fresh}
          onTap={onTap}
          whose={whose}
          label="The fairground: plots joined by paths"
          duo={duo}
          me={mySeat}
        />
      </div>
      <div className="pr-rail pr-left ml-seats" data-n={order.length}>
        {order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const out = isOut(id);
          const score = mv.scores[id] ?? 0;
          const bonus = mv.bonus[id] ?? 0;
          const team = teamOf(id);
          return (
            <div key={id} className="pr-slot">
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={playing && id === mv.turnId}
                mine={id === view.meId}
                out={out}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={score}
                bigKey={score}
                label={out ? 'out' : score === 1 ? 'coin' : 'coins'}
                turnText="Choosing"
                myTurnText="Your turn!"
                skin="ml-seat"
                chip
                chipName={team === null ? melaColorName(seatOf(id)) : TEAM_COLOR_NAMES[team]}
                icon={<StallChip color={colorOf(id)} dim={out} />}
              >
                <span className="ml-row">
                  {team !== null && <span className="ml-own">{`${TEAM_MARKS[team]} own ${ownOf(id)}`}</span>}
                  <span>{`🏪 ${stallsOf(id)}`}</span>
                  {bonus > 0 && <span className="ml-bonus">{`🎟️ +${bonus}`}</span>}
                  {out && <span>👋</span>}
                </span>
              </RailSeat>
            </div>
          );
        })}
      </div>
      <div className="pr-rail pr-right ml-side">
        {teamLine && <p className="ml-teams">{teamLine}</p>}
        <MelaPanel av={mv} mine={myTurn} busy={busy} plan={plan} free={free} waiting={waiting} log={log} onPlace={onPlace} onSwap={onSwap} />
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
        leaveWhat="Your stalls stay on the fairground but you place no more"
        kickWhat="Their stalls stay on the fairground but they place no more"
        watchNote="👀 Watching · you'll play next game"
        myIcon={<StallChip color={colorOf(view.meId)} />}
        youAre={{ color: colorOf(view.meId), name: myName }}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={(id) => colorOf(id)} line={overLine} onNext={() => base.setOverSeen(true)}>
              {teamResult && !view.stopped && (
                <p className="ml-teamwin">
                  <b>{teamResult}</b>
                  <span>{teamLine}</span>
                </p>
              )}
              {!view.stopped && <MelaRecap av={mv} cols={cols} rows={rows} />}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
