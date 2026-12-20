// The Barsaat table (wide): player cards on the left rail, the island (or Baandh's board) in the middle, the dock on the right; pick, preview, lock in, then the rain
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-barsaat.css';
import '../../styles/land-barsaat-ui.css';
import { useEffect, useRef, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { confettiAt } from '../../lib/motion';
import { useOverHold } from '../../lib/overHold';
import { useTimeouts } from '../../lib/useTimeouts';
import type { BarsaatMoveInput, BarsaatView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { BarsaatBoard } from './Board';
import { useLockDeadline } from './clock';
import { BarsaatDock } from './Dock';
import { TEAM_COLOR_NAMES, TEAM_MARKS, TEAM_NAMES } from '../mindkit/sides';
import { fmt, paintOf, plus, pts, seatColorName } from './logic';
import { barsaatSfx } from './sounds';
import { useBarsaat, type BarsaatFx } from './useBarsaat';

export function BarsaatTable(props: TableProps) {
  const bv = props.view.plugged?.kind === 'barsaat' ? props.view.plugged.barsaat : null;
  if (!bv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Clouds gathering…</p>
      </main>
    );
  }
  return <BarsaatInner {...props} bv={bv} />;
}

const TIPS_NADI = ['Lowering one ridge can send a whole valley to your coast', 'A lake drains over its lowest rim: raise the rim to keep it', 'Your dam (+3) is once a game: save it for a big valley', 'A square changed 3 times is rock and can never change'];
const TIPS_BAANDH = ['Fields in a hollow hold water; pile blocks round them', 'Later monsoons count more: ×1, ×2, then ×3', 'Rivals can pile blocks into your field to fill it in', 'Last place drops 3 blocks a round'];

function BarsaatInner({ view, actions, bubbles, auth, notes = [], bv }: TableProps & { bv: BarsaatView }) {
  const order = useSeatOrder(view, bv.seats);
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, bubbleOf, show } = base;
  const boardRef = useRef<HTMLDivElement>(null);
  const colorOf = (id: string | null | undefined) => paintOf(bv, bv.seats.indexOf(id ?? ''));
  // 2v2: teams, each player's own points, the team result
  const teamOf = (id: string): 0 | 1 | null => (bv.teams ? (bv.teams[0].includes(id) ? 0 : 1) : null);
  const ownOf = (id: string) => bv.ownScores?.[id] ?? bv.scores[id] ?? 0;
  const teamLine = bv.teamScores ? `${TEAM_MARKS[0]} ${fmt(bv.teamScores[0])} · ${TEAM_MARKS[1]} ${fmt(bv.teamScores[1])}` : '';
  const tie = !!bv.teams && bv.teams.every((x) => x.some((id) => bv.winnerIds.includes(id)));
  const wonTeam = bv.winnerIds.length ? teamOf(bv.winnerIds[0]) : null;
  const teamResult = !bv.teams || !bv.winnerIds.length ? '' : tie ? 'Tie' : wonTeam !== null ? `${TEAM_NAMES[wonTeam]} wins` : '';
  const nameOfSeat = (s: number) => name(bv.seats[s] ?? '');
  const fx: BarsaatFx = {
    pick: barsaatSfx.pick,
    mud: barsaatSfx.mud,
    lock: barsaatSfx.lock,
    nope: barsaatSfx.nope,
    reveal(scored, mine) {
      if (!scored) return barsaatSfx.mud();
      barsaatSfx.rain();
      if (bv.mode === 'baandh') tm.later(() => barsaatSfx.thunder(), 200);
      if (mine > 0) tm.later(() => barsaatSfx.drip(mine), 900);
    },
    say(text, tone, sub, delay = 0) {
      show({ text, sub, tone: tone === 'bad' ? 'red' : tone }, delay, 1800);
    },
    later: (fn, ms) => void tm.later(fn, ms),
  };
  const send = (move: BarsaatMoveInput) => actions.gameMove({ kind: 'barsaat', move });
  const st = useBarsaat(view, bv, send, fx, name);
  const turnEndsAt = useTurnEndsAt(view);
  const endsAt = useLockDeadline(bv.lock, turnEndsAt);
  const overReady = useOverHold(view, st.pops.length > 0);
  const leftIds = view.leftPlayers.map((p) => p.id);
  const isOut = (id: string) => bv.out.includes(id) || leftIds.includes(id);
  const people = [...view.players, ...view.leftPlayers];

  // the end: a tune, and confetti over the board when I win
  useEffect(() => {
    if (view.phase !== 'over' || view.stopped) return;
    const iWon = view.winnerIds.includes(view.meId);
    tm.later(() => barsaatSfx.win(), 900);
    if (iWon) tm.later(() => confettiAt(boardRef.current, { count: 70, spread: 1.1 }), 1000);
    const w = view.winnerIds[0];
    if (w && teamResult) show({ text: teamResult, sub: teamLine, tone: iWon ? 'gold' : 'info' }, 900, 1900);
    else if (w) show({ text: iWon ? (view.winnerIds.length > 1 ? 'You share the win! 🌧️' : 'The monsoon is yours! 🌧️') : `${name(w)} wins`, sub: pts(bv.scores[w] ?? 0), tone: iWon ? 'gold' : 'info' }, 900, 1900);
  }, [view.phase]);

  // someone left: they score no more
  const outSeen = useRef(bv.out.length);
  useEffect(() => {
    const fresh = bv.out.slice(outSeen.current);
    outSeen.current = bv.out.length;
    if (!fresh.length || view.phase === 'over') return;
    show({ text: `${name(fresh[fresh.length - 1])} left the game`, sub: 'They score no more', tone: 'info' }, 300, 1700);
  }, [bv.out.length]);

  const last = bv.last;
  const mySeat = bv.seats.indexOf(view.meId);
  const myScore = ownOf(view.meId);
  const infoMine = me && (
    <div className="bs-info">
      <p className="tinfo-counts">
        <span>{bv.mode === 'nadi' ? '🌊 Nadi Chor' : '🧱 Baandh'}</span>
        <span>{bv.phase === 'draft' ? '🚩 Field draft' : `🌧️ Round ${bv.round} of ${bv.rounds}`}</span>
        <span>{`💧 You have ${pts(myScore)}`}</span>
      </p>
    </div>
  );
  const rankOf = (id: string) => 1 + order.filter((x) => (bv.scores[x] ?? 0) > (bv.scores[id] ?? 0)).length;
  const placeOf = (id: string) => bv.places[id] ?? rankOf(id);
  const overLine = (id: string) => (isOut(id) ? `👋 Left · ${pts(ownOf(id))}` : pts(ownOf(id)));
  const myTeam = mySeat >= 0 ? teamOf(view.meId) : null;
  const turnCol = bv.phase === 'draft' && bv.turnId ? colorOf(bv.turnId) : mySeat >= 0 ? colorOf(view.meId) : '#fff';
  const label = bv.mode === 'nadi' ? 'The island: tap a land square' : 'The fields board: tap a square';

  return (
    <main className={cx('table lu-table pt-table pr-wide bs-table', (st.canLock || st.draftTurn) && 'pt-my-turn')} style={{ '--turn-col': turnCol } as CSSProperties}>
      <div className="lu-room bs-room" aria-hidden />
      <div className="lu-stage pt-stage">
        <div ref={boardRef} className="lu-plane pt-plane bs-stage">
          <BarsaatBoard bv={bv} shown={st.shown} real={bv.height} names={nameOfSeat} sel={st.sel} flips={st.flips} badges={st.badges} rings={st.rings} pops={st.pops} can={st.can} onTap={st.tap} label={label} me={mySeat} />
        </div>
      </div>
      <div className="pr-rail pr-left bs-seats" data-n={order.length}>
        {order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const out = isOut(id);
          const seat = bv.seats.indexOf(id);
          const score = bv.scores[id] ?? 0;
          const got = last?.gained[id] ?? 0;
          const lockedNow = bv.lock.locked.includes(id);
          const choosing = playing && bv.phase === 'build' && !out;
          const team = teamOf(id);
          return (
            <div key={id} className="pr-slot">
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={playing && bv.phase === 'draft' && id === bv.turnId}
                mine={id === view.meId}
                out={out}
                bubble={bubbleOf(id)}
                turnEndsAt={endsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={fmt(score)}
                bigKey={fmt(score)}
                label={out ? 'out' : fmt(score) === '1' ? 'point' : 'points'}
                turnText="Picking"
                myTurnText="Pick a field!"
                skin="bs-seat"
                chip
                chipName={team === null ? seatColorName(seat) : TEAM_COLOR_NAMES[team]}
              >
                {team !== null && <span className="bs-row own">{`${TEAM_MARKS[team]} own ${fmt(ownOf(id))}`}</span>}
                {out ? (
                  <span className="bs-row out">👋 Left</span>
                ) : choosing ? (
                  <span className={cx('bs-row', lockedNow ? 'locked' : 'wait')}>{lockedNow ? '✓ Locked' : 'Choosing…'}</span>
                ) : got > 0 ? (
                  <span key={last?.round} className="bs-row gain">{`${plus(got)} ${bv.mode === 'nadi' ? 'last rain' : 'last monsoon'}`}</span>
                ) : null}
                {!out && bv.mode === 'nadi' && bv.damLeft.includes(id) && <span className="bs-row dam" title="Dam not used yet">🧱</span>}
                {!out && bv.mode === 'baandh' && (bv.blocks[id] ?? 2) > 2 && bv.phase === 'build' && <span className="bs-row extra">{`${bv.blocks[id]} blocks`}</span>}
              </RailSeat>
            </div>
          );
        })}
      </div>
      <div className="pr-rail pr-right bs-side">
        <BarsaatDock bv={bv} st={st} endsAt={endsAt} />
      </div>
      <PartyChrome
        view={view}
        actions={actions}
        auth={auth}
        notes={notes}
        base={base}
        status={st.status}
        mine={st.canLock || st.draftTurn}
        infoMine={infoMine}
        tips={bv.mode === 'nadi' ? TIPS_NADI : TIPS_BAANDH}
        leaveWhat="The island stays as it is but you score no more"
        kickWhat="The island stays as it is but they score no more"
        watchNote="👀 Watching · you'll play next game"
        youAre={mySeat >= 0 ? { color: colorOf(view.meId), name: myTeam === null ? seatColorName(mySeat) : TEAM_COLOR_NAMES[myTeam] } : undefined}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={(id) => colorOf(id)} line={overLine} onNext={() => base.setOverSeen(true)}>
              {teamResult && !view.stopped && (
                <p className="bs-teamwin">
                  <b>{teamResult}</b>
                  <span>{teamLine}</span>
                </p>
              )}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
