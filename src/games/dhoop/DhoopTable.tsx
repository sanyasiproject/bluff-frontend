// The Dhoop Chhaon table (wide): player cards on the left rail, the solar park in the middle, the dock on the right; plan up to two actions, see the sunshine, lock in
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-dhoop.css';
import '../../styles/land-dhoop-ui.css';
import { useEffect, useRef, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { confettiAt } from '../../lib/motion';
import { useOverHold } from '../../lib/overHold';
import { useTimeouts } from '../../lib/useTimeouts';
import type { DhoopMoveInput, DhoopView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { DhoopBoard } from './Board';
import { useLockDeadline } from './clock';
import { DhoopDock } from './Dock';
import { TEAM_COLOR_NAMES, TEAM_COLORS, TEAM_MARKS } from '../mindkit/sides';
import { dayOf, dhoopTeam, dhoopTeamResult, phaseName, pieceColor, pts, seatColorName } from './logic';
import { dhoopSfx } from './sounds';
import { useDhoop, type DhoopFx } from './useDhoop';

export function DhoopTable(props: TableProps) {
  const dv = props.view.plugged?.kind === 'dhoop' ? props.view.plugged.dhoop : null;
  if (!dv) {
    return (
      <main className="screen center-screen">
        <p className="muted">The sun is rising…</p>
      </main>
    );
  }
  return <DhoopInner {...props} dv={dv} />;
}

const TIPS = [
  'A tall piece shades the cells beside it: place yours where rivals stand in its shadow',
  'Shadows fall west in the morning, north at noon, east in the evening',
  'Every sale drops the tariff by 1: sell before the others do',
  'Unsold pieces score nothing at sunset; leftover sunshine scores 1 per 3',
  'Growing costs more for each piece you already have at that height',
];

function DhoopInner({ view, actions, bubbles, auth, notes = [], dv }: TableProps & { dv: DhoopView }) {
  const order = useSeatOrder(view, dv.seats);
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, name, bubbleOf, show } = base;
  const boardRef = useRef<HTMLDivElement>(null);
  // 2v2: seats and pieces in their team's colour
  const colorOf = (id: string | null | undefined) => pieceColor(dv, dv.seats.indexOf(id ?? ''));
  const teamOf = (seat: number): 0 | 1 | null => (dv.teams && seat >= 0 ? (seat % 2 === 0 ? 0 : 1) : null);
  const nameOfSeat = (s: number) => name(dv.seats[s] ?? '');
  const fx: DhoopFx = {
    pick: dhoopSfx.pick,
    undo: dhoopSfx.undo,
    lock: dhoopSfx.lock,
    nope: dhoopSfx.nope,
    reveal(sold, mine) {
      dhoopSfx.sunMove();
      if (sold) tm.later(() => dhoopSfx.sale(mine > 0), 300);
    },
    say(text, tone, sub, delay = 0) {
      show({ text, sub, tone: tone === 'bad' ? 'red' : tone }, delay, 1800);
    },
    later: (fn, ms) => void tm.later(fn, ms),
  };
  const send = (move: DhoopMoveInput) => actions.gameMove({ kind: 'dhoop', move });
  const st = useDhoop(view, dv, send, fx, name);
  const turnEndsAt = useTurnEndsAt(view);
  const endsAt = useLockDeadline(dv.lock, turnEndsAt);
  const overReady = useOverHold(view, st.pops.length > 0);
  const leftIds = view.leftPlayers.map((p) => p.id);
  const isOut = (id: string) => dv.out.includes(id) || leftIds.includes(id);
  const people = [...view.players, ...view.leftPlayers];

  // the end: a tune, and confetti over the park when I win
  useEffect(() => {
    if (view.phase !== 'over' || view.stopped) return;
    const iWon = view.winnerIds.includes(view.meId);
    tm.later(() => dhoopSfx.win(), 900);
    if (iWon) tm.later(() => confettiAt(boardRef.current, { count: 70, spread: 1.1 }), 1000);
    const w = view.winnerIds[0];
    if (w) show({ text: iWon ? (view.winnerIds.length > 1 ? 'You share the win! ☀️' : 'The park is yours! ☀️') : `${name(w)} wins`, sub: pts(dv.scores[w] ?? 0), tone: iWon ? 'gold' : 'info' }, 900, 1900);
  }, [view.phase]);

  // someone left: their pieces stay but earn and score no more
  const outSeen = useRef(dv.out.length);
  useEffect(() => {
    const fresh = dv.out.slice(outSeen.current);
    outSeen.current = dv.out.length;
    if (!fresh.length || view.phase === 'over') return;
    show({ text: `${name(fresh[fresh.length - 1])} left the park`, sub: 'Their pieces stay and still cast shade', tone: 'info' }, 300, 1700);
  }, [dv.out.length]);

  const last = dv.last;
  const mySeat = dv.seats.indexOf(view.meId);
  const myScore = dv.scores[view.meId] ?? 0;
  const infoMine = me && (
    <div className="dh-info">
      <p className="tinfo-counts">
        <span>{dv.over ? '🌇 Sunset' : `☀️ Day ${dayOf(dv.phase)} · ${phaseName(dv.phase)}`}</span>
        <span>{`💰 You have ${pts(myScore)}`}</span>
        <span>{`🔆 Sunshine ${dv.sun[view.meId] ?? 0}`}</span>
      </p>
    </div>
  );
  const rankOf = (id: string) => 1 + order.filter((x) => (dv.scores[x] ?? 0) > (dv.scores[id] ?? 0)).length;
  const placeOf = (id: string) => dv.places[id] ?? rankOf(id);
  const overLine = (id: string) => (isOut(id) ? `👋 Left · ${pts(dv.scores[id] ?? 0)}` : pts(dv.scores[id] ?? 0));
  const turnCol = mySeat >= 0 ? colorOf(view.meId) : '#fff';

  return (
    <main className={cx('table lu-table pt-table pr-wide dh-table', st.canLock && 'pt-my-turn')} style={{ '--turn-col': turnCol } as CSSProperties}>
      <div className="lu-room dh-room" aria-hidden />
      <div className="lu-stage pt-stage">
        <div ref={boardRef} className="lu-plane pt-plane dh-stage">
          <DhoopBoard
            size={dv.size}
            shown={st.shown}
            real={st.real}
            phase={dv.phase}
            names={nameOfSeat}
            mySeat={mySeat}
            badges={st.badges}
            bumped={st.bumped}
            bumpKey={last?.phase}
            pops={st.pops}
            can={st.can}
            onTap={st.tap}
            label="The solar park: tap a cell to plan"
            team={dhoopTeam(dv)}
            colorOf={(s) => pieceColor(dv, s)}
          />
        </div>
      </div>
      <div className="pr-rail pr-left dh-seats" data-n={order.length}>
        {dv.teams && dv.teamScores && (
          <p className="dh-teambar">
            {([0, 1] as const).map((t) => (
              <span key={t} className={cx('dh-tb', dv.teamScores![t] > dv.teamScores![1 - t] && 'lead')} style={{ '--tc': TEAM_COLORS[t] } as CSSProperties}>
                <i aria-hidden>{TEAM_MARKS[t]}</i>
                <b>{dv.teamScores![t]}</b>
              </span>
            ))}
          </p>
        )}
        {order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const out = isOut(id);
          const seat = dv.seats.indexOf(id);
          const score = dv.scores[id] ?? 0;
          const sold = last?.sold[id] ?? 0;
          const lockedNow = dv.lock.locked.includes(id);
          const choosing = st.playing && !out;
          const team = teamOf(seat);
          const own = dv.ownScores?.[id];
          return (
            <div key={id} className="pr-slot">
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={false}
                mine={id === view.meId}
                out={out}
                bubble={bubbleOf(id)}
                turnEndsAt={endsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={score}
                bigKey={score}
                label={out ? 'out' : score === 1 ? 'point' : 'points'}
                skin="dh-seat"
                chip
                chipName={team !== null ? TEAM_COLOR_NAMES[team] : seatColorName(seat)}
              >
                {team !== null && own !== undefined && <span className="dh-row own">{`${TEAM_MARKS[team]} own ${own}`}</span>}
                {out ? (
                  <span className="dh-row out">👋 Left</span>
                ) : (
                  <>
                    <span className="dh-row sun">{`☀️ ${dv.sun[id] ?? 0}`}</span>
                    {choosing && <span className={cx('dh-row', lockedNow ? 'locked' : 'wait')}>{lockedNow ? '✓ Locked' : 'Choosing…'}</span>}
                    {sold > 0 && <span key={last?.phase} className="dh-row gain">{`💰 +${sold}`}</span>}
                  </>
                )}
              </RailSeat>
            </div>
          );
        })}
      </div>
      <div className="pr-rail pr-right dh-side">
        <DhoopDock dv={dv} st={st} endsAt={endsAt} />
      </div>
      <PartyChrome
        view={view}
        actions={actions}
        auth={auth}
        notes={notes}
        base={base}
        status={st.status}
        mine={st.canLock}
        infoMine={infoMine}
        tips={TIPS}
        leaveWhat="Your pieces stay in the park but you score no more"
        kickWhat="Their pieces stay in the park but they score no more"
        watchNote="👀 Watching · you'll play next game"
        youAre={mySeat >= 0 ? { color: colorOf(view.meId), name: teamOf(mySeat) !== null ? TEAM_COLOR_NAMES[teamOf(mySeat)!] : seatColorName(mySeat) } : undefined}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={(id) => colorOf(id)} line={overLine} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && dhoopTeamResult(dv) && <p className="dh-over-team">{dhoopTeamResult(dv)}</p>}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
