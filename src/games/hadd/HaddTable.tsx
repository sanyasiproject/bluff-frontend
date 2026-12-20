// The Hadd table (Wide): surveyors on the left, the field on felt in the middle, the turn clock, my pick, Lock in and the log on the right
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-hadd-board.css';
import '../../styles/land-hadd.css';
import '../../styles/land-hadd-ui.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { confettiAt, reducedMotion } from '../../lib/motion';
import { useOverHold } from '../../lib/overHold';
import { unlockSpeech } from '../../lib/speech';
import { useTapAgainToPlace } from '../../lib/tapPlace';
import { useTimeouts } from '../../lib/useTimeouts';
import { HADD_LOCK_MS, type HaddView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { TEAM_COLOR_NAMES, TEAM_COLORS, TEAM_MARKS, TEAM_NAMES } from '../mindkit/sides';
import { HADD_COLOR_NAMES, haddHint, haddPaint, haddPreview, initialOf, useHaddLog, useLockLeft } from './bits';
import { HaddBoard, type HaddFx } from './HaddBoard';
import { haddSfx } from './sounds';

export function HaddTable(props: TableProps) {
  const hv = props.view.plugged?.kind === 'hadd' ? props.view.plugged.hadd : null;
  if (!hv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Marking the fields…</p>
      </main>
    );
  }
  return <HaddInner {...props} hv={hv} />;
}

function HaddInner({ view, actions, bubbles, auth, notes = [], hv }: TableProps & { hv: HaddView }) {
  const order = useSeatOrder(view, hv.seats);
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, bubbleOf, show } = base;
  const tm = useTimeouts();
  const overReady = useOverHold(view, false, 3200);
  const meId = view.meId;
  const people = [...view.players, ...view.leftPlayers];
  const plain = (id: string) => people.find((p) => p.id === id)?.name ?? '?';
  const colorOf = (id: string | null | undefined) => haddPaint(hv, hv.seats.indexOf(id ?? ''));
  // 2v2: teams, my team, each player's own points
  const teamOf = (id: string): 0 | 1 | null => (hv.teams ? (hv.teams[0].includes(id) ? 0 : 1) : null);
  const ownOf = (id: string): number | null => hv.ownScores?.[id] ?? null;
  const colors = hv.seats.map((_, s) => haddPaint(hv, s));
  const nameOf = (s: number) => name(hv.seats[s]);
  const mySeat = hv.seats.indexOf(meId);
  const seated = !!me && mySeat >= 0;
  const inPlay = seated && hv.pos[mySeat] >= 0 && !hv.out.includes(meId) && !hv.over;
  const myLocked = hv.myLock !== null || hv.lock.locked.includes(meId);
  const open = playing && !hv.over && hv.lock.endsAt !== null;
  const [busy, setBusy] = useState(false);
  const live = open && inPlay && !myLocked && !busy;
  const reach = useMemo(() => new Set(live ? hv.reach : []), [live, hv.reach]);
  const [sel, setSel] = useState<number | null>(null);
  const [again] = useTapAgainToPlace();
  const left = useLockLeft(hv.lock);
  const log = useHaddLog(hv, nameOf);
  const boardRef = useRef<HTMLDivElement>(null);

  // a new turn starts clean
  useEffect(() => setSel(null), [hv.turn]);
  useEffect(() => {
    if (sel !== null && !reach.has(sel)) setSel(null);
  }, [reach]);

  // the last three seconds tick while I still have to choose
  useEffect(() => {
    if (live && left !== null && left > 0 && left <= 3) haddSfx.tick(left === 1);
  }, [left]);

  // a reveal: pieces hop, then the claim, chip, capture or thud; a banner when it's about me
  const seen = useRef(log[0]?.turn ?? 0);
  useEffect(() => {
    const t = log[0];
    if (!t || t.turn === seen.current) return;
    seen.current = t.turn;
    haddSfx.hop();
    const rs = t.items.map((x) => x.result);
    tm.later(() => {
      if (rs.includes('capture')) haddSfx.capture();
      else if (rs.includes('chip')) haddSfx.chip();
      else if (rs.includes('claim') || rs.includes('fortify')) haddSfx.claim();
      if (rs.includes('bounce') || rs.includes('blocked')) tm.later(() => haddSfx.thud(), 140);
    }, 420);
    const mine = t.items.find((x) => x.seat === mySeat);
    const hurt = t.items.find((x) => x.seat !== mySeat && x.text.includes(' your '));
    if (mine?.result === 'capture') show({ text: mine.text, tone: 'gold' }, 450, 1700);
    else if (hurt) {
      show({ text: hurt.text, tone: 'red' }, 450, 1700);
      tm.later(() => haddSfx.lost(), 700);
    } else if (mine?.result === 'bounce') show({ text: 'You bounced', sub: 'Someone picked the same cell', tone: 'info' }, 450, 1600);
    else if (mine?.result === 'blocked') show({ text: 'You were blocked', sub: 'A piece stands on that cell', tone: 'info' }, 450, 1600);
  }, [log[0]?.turn]);

  // the end: confetti over the field for the winners
  const wasOver = useRef(hv.over);
  useEffect(() => {
    if (!hv.over || wasOver.current) return;
    wasOver.current = true;
    if (!view.stopped && hv.winnerIds.includes(meId) && !reducedMotion()) tm.later(() => confettiAt(boardRef.current, { count: 70, spread: 1.2 }), 700);
  }, [hv.over]);

  // one lock at a time, even when a tap and a click land together
  const sending = useRef(false);
  const lock = async (cell: number) => {
    if (!live || sending.current || !reach.has(cell)) return;
    unlockSpeech();
    sending.current = true;
    setBusy(true);
    const ok = await actions.gameMove({ kind: 'hadd', move: { type: 'lock', cell } });
    sending.current = false;
    setBusy(false);
    if (!ok) return;
    haddSfx.lock();
    navigator.vibrate?.(20);
  };
  const tap = (cell: number) => {
    unlockSpeech();
    if (!reach.has(cell)) return haddSfx.nope();
    if (sel === cell) return again ? void lock(cell) : undefined;
    setSel(cell);
    haddSfx.pick();
  };

  const fx: HaddFx | null = hv.last ? { turn: hv.last.turn, picks: hv.seats.map((id) => hv.last?.picks[id] ?? -1), results: hv.seats.map((id) => hv.last?.results[id] ?? 'none') } : null;
  const marks = hv.seats.map((id) => initialOf(plain(id)));
  const names = hv.seats.map((id) => name(id));
  const waiting = hv.seats.filter((id, s) => hv.pos[s] >= 0 && !hv.out.includes(id) && !hv.lock.locked.includes(id)).length;
  const hint = sel !== null && live ? haddHint(hv, mySeat, sel, nameOf) : null;
  const gain = sel !== null && live ? haddPreview(hv, mySeat, sel).gain : 0;
  const lockHint = open && hv.myLock !== null && mySeat >= 0 ? haddHint(hv, mySeat, hv.myLock, nameOf) : null;
  const cellsText = (n: number) => `${n} ${n === 1 ? 'cell' : 'cells'}`;
  const scoreOf = (id: string) => hv.scores[id] ?? 0;
  const myTeam = seated ? teamOf(meId) : null;
  const teamLine = hv.teamScores ? `${TEAM_MARKS[0]} ${hv.teamScores[0]} · ${TEAM_MARKS[1]} ${hv.teamScores[1]}` : '';
  const tie = !!hv.teams && hv.teams.every((t) => t.some((id) => hv.winnerIds.includes(id)));
  const wonTeam = hv.winnerIds.length ? teamOf(hv.winnerIds[0]) : null;
  const teamResult = !hv.teams || !hv.winnerIds.length ? '' : tie ? 'Tie' : wonTeam !== null ? `${TEAM_NAMES[wonTeam]} wins` : '';

  let status = '';
  if (open) {
    if (!seated) status = `Turn ${hv.turn} of ${hv.turns}: everyone picks in secret`;
    else if (!inPlay) status = `Turn ${hv.turn} of ${hv.turns}`;
    else if (myLocked) status = waiting > 0 ? `Locked · waiting for ${waiting} more` : 'Locked · revealing';
    else status = hint ?? 'Tap a glowing cell: claim, fortify or chip';
  }
  const infoMine = (
    <p className="tinfo-counts">
      <span>{`🗺️ ${hv.size} × ${hv.size} field · ${hv.turns} turns`}</span>
      {seated && <span>{`🏠 ${cellsText(hv.cells[meId] ?? 0)} · ${ownOf(meId) ?? scoreOf(meId)} points`}</span>}
    </p>
  );
  const tips = ['Claim empty cells early: nobody can stop a claim but a clash', 'Fortify big cells: a rival must chip every level', 'A cell with a piece on it cannot be chipped', 'Two picks on one cell both bounce, except its owner'];
  const rank = (id: string) => 1 + order.filter((o) => scoreOf(o) > scoreOf(id) || (scoreOf(o) === scoreOf(id) && (hv.cells[o] ?? 0) > (hv.cells[id] ?? 0))).length;
  const placeOf = (id: string) => hv.places[id] ?? rank(id);
  const myColor = seated ? colorOf(meId) : '#f6c453';
  const youAre = myTeam !== null ? { color: TEAM_COLORS[myTeam], name: TEAM_COLOR_NAMES[myTeam] } : seated ? { color: myColor, name: HADD_COLOR_NAMES[mySeat % HADD_COLOR_NAMES.length] } : undefined;
  const lockText = myLocked ? '🔒 Locked in' : busy ? 'Locking…' : 'Lock in';
  const share = left === null ? 0 : Math.min(1, (left * 1000) / HADD_LOCK_MS);

  return (
    <main className={cx('table lu-table pt-table pr-wide hd-table', live && 'pt-my-turn')} style={{ '--turn-col': myColor } as CSSProperties}>
      <div className="lu-room hd-room" aria-hidden />
      <div className="hd-layout">
        <aside className={cx('hd-seats', order.length > 3 && 'many', order.length > 4 && 'crowd')}>
          {order.map((id, s) => {
            const pl = view.players.find((x) => x.id === id);
            const out = hv.pos[s] < 0 || hv.out.includes(id);
            const done = hv.lock.locked.includes(id);
            const place = hv.places[id];
            const team = teamOf(id);
            const own = ownOf(id);
            return (
              <RailSeat
                key={id}
                player={pl}
                goneName={plain(id)}
                color={colorOf(id)}
                turn={false}
                mine={id === meId}
                out={out && !hv.over}
                bubble={bubbleOf(id)}
                onTap={pl && id !== meId ? () => base.setTarget(pl.id) : undefined}
                big={scoreOf(id)}
                bigKey={scoreOf(id)}
                label={team === null ? cellsText(hv.cells[id] ?? 0) : `${TEAM_MARKS[team]} ${cellsText(hv.cells[id] ?? 0)}`}
                skin={cx('hd-seat', done && open && 'locked')}
                icon={<i className="hd-chip-token" style={{ '--pc': colorOf(id) } as CSSProperties}>{marks[s]}</i>}
              >
                <span className="hd-seat-line">
                  {hv.over ? (
                    <em className="hd-tag">{place === 1 ? '🏆 First' : place ? `#${place}` : ''}</em>
                  ) : out ? (
                    <em className="hd-tag">👋 Left</em>
                  ) : open ? (
                    <em key={done ? 'y' : 'n'} className={cx('hd-tick', done && 'on')}>
                      {done ? '✓ Locked' : '… Choosing'}
                    </em>
                  ) : null}
                  {own !== null && <em className="hd-own">{`own ${own}`}</em>}
                </span>
              </RailSeat>
            );
          })}
        </aside>
        <div className="hd-boardwrap" ref={boardRef}>
          <div className="hd-frame">
            <HaddBoard size={hv.size} value={hv.value} owner={hv.owner} level={hv.level} pos={hv.pos} marks={marks} names={names} reach={live ? reach : undefined} sel={live ? sel : null} locked={hv.myLock} me={mySeat} fx={fx} onTap={tap} colors={colors} />
          </div>
        </div>
        <aside className="hd-side">
          {teamLine && (
            <p className={cx('hd-teams', myTeam !== null && `me${myTeam}`)} style={{ '--t0': TEAM_COLORS[0], '--t1': TEAM_COLORS[1] } as CSSProperties}>
              {teamLine}
            </p>
          )}
          <div className="hd-clock">
            <span className="hd-turn">{hv.over ? 'Final field' : `Turn ${hv.turn} / ${hv.turns}`}</span>
            {left !== null && (
              <b className={cx('hd-secs', left <= 3 && 'low')} aria-label={`${left} seconds left`}>
                {`${left}s`}
              </b>
            )}
            {left !== null && <i className="hd-bar" style={{ transform: `scaleX(${share})` }} aria-hidden />}
          </div>
          <div className={cx('hd-pick', live && sel !== null && 'on')}>
            {live && sel !== null && hint ? (
              <>
                <b>{hint}</b>
                {gain !== 0 && <em className={cx('hd-gain', gain < 0 && 'neg')}>{`${gain > 0 ? '+' : ''}${gain}`}</em>}
              </>
            ) : lockHint ? (
              <>
                <b>{lockHint}</b>
                <em className="hd-gain">🔒</em>
              </>
            ) : (
              <small>{myLocked && open ? 'Your pick is locked. Everyone moves together' : seated && inPlay && open ? 'Tap a glowing cell, then Lock in' : 'Number = sacks · rings = level (max 3) · disc = piece'}</small>
            )}
          </div>
          {seated && inPlay && open && (
            <button type="button" className={cx('btn primary block hd-lock', myLocked && 'done')} disabled={!live || sel === null} onClick={() => sel !== null && void lock(sel)}>
              {lockText}
            </button>
          )}
          <ol className="hd-log" aria-label="Last turns">
            {log.length === 0 && <li className="hd-log-empty">Everyone picks at once. Clashing picks bounce</li>}
            {log.map((t) => (
              <li key={t.turn}>
                <b>{`Turn ${t.turn}`}</b>
                {t.items.length === 0 ? <span>Nothing changed</span> : t.items.map((x) => <span key={x.seat} style={{ '--pc': colors[x.seat] } as CSSProperties}>{x.text}</span>)}
              </li>
            ))}
          </ol>
        </aside>
      </div>
      <PartyChrome
        view={view}
        actions={actions}
        auth={auth}
        notes={notes}
        base={base}
        status={status}
        mine={live}
        infoMine={infoMine}
        tips={tips}
        leaveWhat="Your piece leaves the field; your cells stay and can be chipped"
        kickWhat="Their piece leaves the field; their cells stay"
        watchNote="👀 Watching · you'll play next game"
        myIcon={<i className="hd-chip-token" style={{ '--pc': myColor } as CSSProperties}>{seated ? marks[mySeat] : '?'}</i>}
        youAre={youAre}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={(id) => colorOf(id)} line={(id) => `${ownOf(id) ?? scoreOf(id)} points · ${cellsText(hv.cells[id] ?? 0)}`} onNext={() => base.setOverSeen(true)}>
              {teamResult && !view.stopped && (
                <p className="hd-teamwin">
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
