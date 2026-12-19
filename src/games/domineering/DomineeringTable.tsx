// Domineering table: the slate board in the middle, the players on the rails with their direction (or Any way with Both ways) and moves left (2, or 4 in 2 vs 2)
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-coinrow-ui.css';
import '../../styles/land-domineering.css';
import '../../styles/land-domineering-ui.css';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { MEDALS } from '../../lib/common';
import { confettiAt } from '../../lib/motion';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import type { DomineeringCorner, DomineeringView } from '../../types';
import type { DomDir } from './DomBoard';
import type { TableProps } from '../registry';
import { useOverReady, usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat } from '../turnkit/RailSeat';
import { DomBoard } from './DomBoard';
import { isTeams, layBoth, markOf, partnerOf, roleArrow, roleName, stuckOf, TEAM_COLORS, TEAM_MARKS, teamColor, teamDir, teamName, teamOf, teamOptions, wayClass, wayName, winnersOf } from './domTeams';
import { domSfx } from './sounds';

export { roleArrow, roleName, stuckOf } from './domTeams';

export function DomineeringTable(props: TableProps) {
  const dv = props.view.plugged?.kind === 'domineering' ? props.view.plugged.domineering : null;
  if (!dv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Setting up the board…</p>
      </main>
    );
  }
  return <DomInner {...props} dv={dv} />;
}

function DomInner({ view, actions, bubbles, auth, notes = [], dv }: TableProps & { dv: DomineeringView }) {
  const order = useSeatOrder(view, dv.seats);
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, cornerOf, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const turnEndsAt = useTurnEndsAt(view);
  const overReady = useOverReady(view);
  const won = winnersOf(dv);
  const over = view.phase === 'over' || won.length > 0;
  const myTurn = playing && dv.turnId === view.meId && !!me && !over;
  const live = myTurn && !busy;
  const leftIds = view.leftPlayers.map((p) => p.id);
  // 2 vs 2: 🔵 seats 1 & 3 against 🟠 seats 2 & 4, partners lay the same way
  const teams = isTeams(dv);
  // 2 vs 2 wears the team colours (blue, orange; darker for the second partner), the duel its seat colours
  const colorOf = (id: string | null | undefined) => (teams ? teamColor(dv, id) : null) ?? base.colorOf(id);
  const gone = (id: string) => leftIds.includes(id) || dv.out.includes(id);
  const myTeam = me ? teamOf(dv, view.meId) : -1;
  const myPartner = me && teams ? partnerOf(dv, view.meId) : null;
  // Both ways: everyone lays down or across, so no roles on the cards
  const both = layBoth(dv);
  const dirName = (id: string) => `${teams ? `${markOf(dv, id)} ` : ''}${wayName(dv, id)}`;
  const people = [...view.players, ...view.leftPlayers];
  const colors = dv.seats.map((id) => colorOf(id));
  const dirs = dv.seats.map((id) => dv.roles[id] ?? 'down');
  const mySeat = dv.seats.indexOf(view.meId);
  const myDir = mySeat >= 0 ? dirs[mySeat] : null;
  const stuck = stuckOf(dv, over, leftIds);
  // the end: the side that ran out of room stays dim
  const lost = stuck ? dv.seats.flatMap((id, i) => (won.includes(id) ? [] : [i])) : undefined;
  const icon = (id: string) => <i className={cx('dmn-mini', wayClass(dv, id))} style={{ '--dc': colorOf(id) } as CSSProperties} aria-hidden />;
  // + L corners: an L of 3 squares, any way round, instead of a domino
  const corners = dv.pieces === 'corners';
  const orL = corners ? ' or an L corner' : '';
  // what I may lay: my way (Both ways: either), or an L corner
  const layLine = both ? (corners ? 'Lay a domino ↕ ↔ or an L corner' : 'Lay a domino down ↕ or across ↔') : `${myDir === 'across' ? 'Lay a domino across ↔' : 'Lay a domino down ↕'}${orL}`;

  const seen = useRef(dv.last?.seq ?? 0);
  useEffect(() => {
    const last = dv.last;
    if (!last || last.seq === seen.current) return;
    seen.current = last.seq;
    domSfx.place();
    if (last.auto && last.playerId === view.meId) actions.toast(last.corner != null ? "⏰ Time's up: an L corner was laid for you" : "⏰ Time's up: a domino was laid for you");
  }, [dv.last?.seq]);

  useEffect(() => {
    if (!myTurn) return;
    sfx.turn();
    const left = dv.options[view.meId] ?? 0;
    show({ text: left === 1 ? 'Your last spot 😬' : 'Your turn', sub: layLine, tone: left === 1 ? 'red' : 'good' }, 600, 1200);
  }, [myTurn]);

  // the end: no room for the other side; the winner's dominoes shine
  useEffect(() => {
    if (view.phase !== 'over' || view.stopped || won.length === 0) return;
    const iWon = won.includes(view.meId);
    if (stuck) {
      tm.later(() => domSfx.stuck(), 300);
      const mineLast = dv.last?.playerId === view.meId;
      const sub = !iWon ? undefined : corners ? (mineLast ? 'You laid the last piece' : 'Your partner laid the last piece') : mineLast ? 'You laid the last domino' : 'Your partner laid the last domino';
      show({ text: stuck === view.meId ? (corners ? 'No room for any piece' : 'No room for your domino') : `${name(stuck)} is out of room`, sub, tone: iWon ? 'gold' : 'red' }, 500, 1800);
    }
    if (iWon) {
      tm.later(() => domSfx.win(), 1100);
      tm.later(() => confettiAt(stageRef.current, { count: 70, spread: 1.1 }), 1200);
    }
  }, [view.phase]);

  const placeAt = async (cell: number, dir: DomDir) => {
    if (!live) return;
    unlockSpeech();
    setBusy(true);
    // Both ways: the way picked by the board goes with the move
    await actions.gameMove({ kind: 'domineering', move: both ? { type: 'place', cell, dir } : { type: 'place', cell } });
    setBusy(false);
  };
  const cornerAt = async (cell: number, corner: DomineeringCorner) => {
    if (!live) return;
    unlockSpeech();
    setBusy(true);
    await actions.gameMove({ kind: 'domineering', move: { type: 'corner', cell, corner } });
    setBusy(false);
  };
  const nope = (why: 'domino' | 'corner' | 'turn' = 'domino', dir: DomDir | null = myDir) => {
    domSfx.nope();
    actions.toast(why === 'corner' ? 'No room for an L corner there' : why === 'turn' ? 'No other turn fits there' : dir === 'across' ? 'No room for a domino across there' : 'No room for a domino down there');
  };

  let status = '';
  if (playing && dv.turnId && !over)
    status = myTurn
      ? both
        ? corners ? 'Your turn: lay a domino ↕ ↔ or an L corner' : 'Your turn: lay a domino down ↕ or across ↔'
        : `${myDir === 'across' ? 'Your turn: lay a domino across ↔' : 'Your turn: lay a domino down ↕'}${orL}`
      : dv.turnId === myPartner ? "Your partner's turn" : corners ? `${name(dv.turnId)} is laying a piece` : `${name(dv.turnId)} is laying a domino`;
  const firstId = mySeat >= 0 ? view.meId : dv.seats[0];
  const secondId = dv.seats.find((id) => id !== firstId) ?? '';
  // teams: my team first
  const [ta, tb] = myTeam === 1 ? [1, 0] : [0, 1];
  const movesText = teams
    ? `Moves left: Team ${TEAM_MARKS[ta]} ${teamOptions(dv, ta)} · Team ${TEAM_MARKS[tb]} ${teamOptions(dv, tb)}`
    : `Moves left: ${name(firstId)} ${dv.options[firstId] ?? 0} · ${name(secondId)} ${dv.options[secondId] ?? 0}`;
  const teamIcon = (t: number) => <i className={cx('dmn-mini', both ? 'both' : teamDir(dv, t))} style={{ '--dc': TEAM_COLORS[t] } as CSSProperties} aria-hidden />;
  const movesLine = teams ? (
    <p className="dmn-left">
      {teamIcon(ta)}
      <span>{movesText}</span>
      {teamIcon(tb)}
    </p>
  ) : (
    <p className="dmn-left">
      {icon(firstId)}
      <span>{movesText}</span>
      {icon(secondId)}
    </p>
  );
  const infoMine = me && (
    <div className="cnr-info">
      <p className="tinfo-counts">
        <span>{both ? '↕↔ Everyone lays dominoes down or across' : `${roleArrow(myDir ?? undefined)} ${teams ? 'Your team lays' : 'You lay'} dominoes ${myDir === 'across' ? 'across' : 'down'}`}</span>
        {myPartner && <span>{`${TEAM_MARKS[myTeam]} Team · with ${name(myPartner)}`}</span>}
        {corners && <span>🧩 L corners on: 3 squares, any way round</span>}
        <span>{corners ? `🟦 ${dv.size} × ${dv.size} board · ${dv.moves} pieces laid` : `🟦 ${dv.size} × ${dv.size} board · ${dv.moves} dominoes laid`}</span>
        <span>{movesText}</span>
      </p>
    </div>
  );
  const tips = teams
    ? ['Turns go 🔵, 🟠, 🔵, 🟠: partners take turns in turn', both ? 'Leave room your partner can use' : 'Your partner lays the same way: leave room you can both use', 'Each domino you lay can block two of theirs', 'A team whose player has no room on their turn loses']
    : both
      ? ['Lay down or across: block the spots they need', 'Each domino you lay can block two of theirs', 'Whoever has no room on their turn loses']
      : ['Down moves first', 'Each domino you lay can block two of theirs', 'Keep safe spots only you can use for later', 'Whoever has no room on their turn loses'];
  // + L corners: one more tip in front
  const allTips = corners ? ['An L corner fills 3 squares: it can block both ways at once', ...tips] : tips;
  const lastWord = corners ? 'Laid the last piece' : 'Laid the last domino';
  const placeOf = (id: string) => dv.places[id] ?? (won.includes(id) ? 1 : 2);
  const overLine = (id: string) =>
    teams
      ? gone(id) ? 'Left the game' : id === stuck ? 'Out of room' : won.includes(id) && dv.last?.playerId === id ? lastWord : both ? `Team ${markOf(dv, id)}` : `${markOf(dv, id)} Team ${roleName(dv.roles[id])}`
      : leftIds.includes(id) ? 'Left the game' : id === dv.winner ? lastWord : id === stuck ? 'Out of room' : both ? wayName(dv, id) : `${roleName(dv.roles[id])} player`;
  const winTeam = teams && won.length ? teamOf(dv, won[0]) : -1;
  const leaveWhat = !teams ? 'Your dominoes stay and the other player wins' : myPartner && !gone(myPartner) ? 'Your dominoes stay and your partner plays on alone' : 'Your dominoes stay and the other team wins';

  return (
    <main className={cx('table lu-table pt-table pr-wide dmn-table', myTurn && 'pt-my-turn')} style={{ '--turn-col': dv.turnId ? colorOf(dv.turnId) : '#fff' } as CSSProperties}>
      <div className="lu-room dmn-room" aria-hidden />
      <div className="lu-stage pt-stage dmn-stage">
        <div ref={stageRef} className="lu-plane pt-plane dmn-plane">
          <DomBoard
            size={dv.size}
            cells={dv.cells}
            colors={colors}
            dirs={dirs}
            last={dv.last}
            live={live}
            myDir={myDir}
            mySeat={mySeat}
            laid={dv.laid}
            corners={corners}
            both={both}
            onPlace={(c, d) => void placeAt(c, d)}
            onCorner={(c, k) => void cornerAt(c, k)}
            onNope={nope}
            onPick={domSfx.pick}
            stuck={stuck ? dv.seats.indexOf(stuck) : -1}
            lost={lost}
            info={movesLine}
          />
        </div>
      </div>
      <Rails
        items={order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const out = gone(id);
          const partner = partnerOf(dv, id);
          const turn = playing && id === dv.turnId && !over;
          const n = dv.options[id] ?? 0;
          const place = view.phase === 'over' ? dv.places[id] : undefined;
          return {
            id,
            corner: cornerOf(id),
            node: (
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={turn}
                mine={id === view.meId}
                out={out}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={place ? (MEDALS[place - 1] ?? place) : n}
                bigKey={place ? `p${place}` : n}
                label={n === 1 ? 'move left' : 'moves left'}
                turnText="Laying"
                myTurnText="Lay!"
                skin={cx('dmn-seat', playing && !over && n <= 2 && 'low')}
                chip
                icon={icon(id)}
                chipName={dirName(id)}
              >
                {out && <span className="cnr-row out">👋 Left</span>}
                {!out && teams && id === myPartner && <span className="cnr-row dmn-partner">🤝 Partner</span>}
                {!out && teams && !!partner && gone(partner) && <span className="cnr-row dmn-alone">Plays on alone</span>}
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
        tips={allTips}
        leaveWhat={leaveWhat}
        kickWhat={teams ? 'Their partner plays on alone' : 'The other player wins'}
        watchNote="👀 Watching · you'll play next game"
        myIcon={icon(view.meId)}
        youAre={me && myDir && (teams || !both) ? { color: colorOf(view.meId), name: teams && myTeam >= 0 ? teamName(dv, myTeam) : wayName(dv, view.meId) } : undefined}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={colorOf} line={overLine} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && winTeam >= 0 && <p className="chp-recap dmn-team-win">{`${teamName(dv, winTeam)} wins`}</p>}
              {!view.stopped && <p className="chp-recap">{corners ? `🟦 ${dv.moves} pieces on a ${dv.size} × ${dv.size} board` : `🟦 ${dv.moves} dominoes on a ${dv.size} × ${dv.size} board`}</p>}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
