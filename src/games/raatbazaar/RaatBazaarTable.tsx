// The Raat Bazaar table (Wide): players on the left, the night market on felt in the middle, the clock, my two runners, Done and the log on the right
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-raat-board.css';
import '../../styles/land-raat.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { confettiAt, reducedMotion } from '../../lib/motion';
import { useOverHold } from '../../lib/overHold';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import { RAAT_LOCK_MS, type RaatBazaarMoveInput, type RaatBazaarView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { TEAM_MARKS, TEAM_NAMES } from '../mindkit/sides';
import { anyStallAt, initialOf, myRunners, planText, RAAT_COLOR_NAMES, raatPlanOf, raatSeatColors, raatSides, routeOf, useLockLeft, useRaatDist, useRaatLog } from './logic';
import { MarketBoard, type RaatFx, type RaatRoute } from './MarketBoard';
import { raatSfx } from './sounds';

export function RaatBazaarTable(props: TableProps) {
  const rv = props.view.plugged?.kind === 'raatbazaar' ? props.view.plugged.raatbazaar : null;
  if (!rv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Lighting the lanterns…</p>
      </main>
    );
  }
  return <RaatInner {...props} rv={rv} />;
}

function RaatInner({ view, actions, bubbles, auth, notes = [], rv }: TableProps & { rv: RaatBazaarView }) {
  const order = useSeatOrder(view, rv.seats);
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, bubbleOf, show } = base;
  const tm = useTimeouts();
  const overReady = useOverHold(view, false, 3000);
  const meId = view.meId;
  const people = [...view.players, ...view.leftPlayers];
  const plain = (id: string) => people.find((p) => p.id === id)?.name ?? '?';
  // 2v2 (rv.teams set): everything a seat owns wears its team's colour
  const teams = !!rv.teams;
  const colors = raatSeatColors(rv);
  const seatColor = (seat: number) => colors[Math.max(0, seat)] ?? colors[0];
  const colorOf = (id: string | null | undefined) => seatColor(rv.seats.indexOf(id ?? ''));
  const mySeat = rv.seats.indexOf(meId);
  const seated = !!me && mySeat >= 0;
  const mine = useMemo(() => (seated ? myRunners(rv, mySeat) : []), [rv.runners, mySeat, seated]);
  const inPlay = seated && mine.length > 0 && !rv.out.includes(meId) && !rv.over;
  const open = playing && !rv.over && rv.lock.endsAt !== null;
  const myLocked = rv.lock.locked.includes(meId);
  const orders = rv.myOrders ?? [];
  const [busy, setBusy] = useState(false);
  const live = open && inPlay && !busy;
  const dist = useRaatDist(rv);
  const left = useLockLeft(rv.lock);
  const log = useRaatLog(rv, name);
  const boardRef = useRef<HTMLDivElement>(null);
  const [steer, setSteer] = useState(0);

  // a new market: steer the first runner again
  useEffect(() => setSteer(0), [rv.market]);

  // the last three seconds tick while I still have to choose
  useEffect(() => {
    if (live && !myLocked && left !== null && left > 0 && left <= 3) raatSfx.tick(left === 1);
  }, [left]);

  // a minute's reveal: footsteps, then coins for the stalls that opened; a banner when it's about me
  const lastKey = rv.last ? `${rv.last.market}-${rv.last.minute}` : '';
  const seen = useRef(lastKey);
  useEffect(() => {
    if (!rv.last || lastKey === seen.current) return;
    seen.current = lastKey;
    raatSfx.step();
    const opened = rv.last.opened;
    if (!opened.length) return;
    const myOpen = opened.find((o) => o.seats.includes(meId));
    tm.later(() => {
      if (myOpen && myOpen.seats.length > 1) raatSfx.split();
      else if (myOpen) raatSfx.open(myOpen.each >= 100);
      else raatSfx.rival();
    }, 380);
    if (myOpen) {
      const rate = rv.stalls[myOpen.stall]?.rate ?? 0;
      // 2v2: a split is between teams; with only my partner it is all ours
      const sides = raatSides(rv, myOpen.seats);
      if (sides > 1) show({ text: `Split the ${rate} stall`, sub: teams ? `${myOpen.each} a team` : `${myOpen.each} each`, tone: 'info' }, 400, 1500);
      else if (myOpen.seats.length > 1) show({ text: `+${myOpen.each}`, sub: `You and your partner opened the ${rate} stall`, tone: 'gold' }, 400, 1500);
      else show({ text: `+${myOpen.each}`, sub: `You opened the ${rate} stall`, tone: 'gold' }, 400, 1500);
    }
  }, [lastKey]);

  // a new market: a gong and a banner
  const seenMarket = useRef(rv.market);
  useEffect(() => {
    if (seenMarket.current === rv.market) return;
    seenMarket.current = rv.market;
    raatSfx.market();
    show({ text: `Market ${rv.market} of ${rv.markets}`, sub: 'A new map. Runners back at the gates', tone: 'info' }, 200, 1800);
  }, [rv.market]);

  // the end: confetti over the market for the winners
  const wasOver = useRef(rv.over);
  useEffect(() => {
    if (!rv.over || wasOver.current) return;
    wasOver.current = true;
    if (!view.stopped && rv.winnerIds.includes(meId) && !reducedMotion()) tm.later(() => confettiAt(boardRef.current, { count: 70, spread: 1.2 }), 700);
  }, [rv.over]);

  const sending = useRef(false);
  const send = async (move: RaatBazaarMoveInput) => {
    if (sending.current) return false;
    unlockSpeech();
    sending.current = true;
    setBusy(true);
    const ok = await actions.gameMove({ kind: 'raatbazaar', move });
    sending.current = false;
    setBusy(false);
    return ok;
  };
  const steerRunner = mine.find((r) => r.k === steer) ?? mine[0];
  const order1 = (k: number) => orders[k] ?? null;
  const setOrder = async (k: number, node: number | null) => {
    const ok = await send({ type: 'order', runner: k, node });
    if (!ok) return;
    raatSfx.order();
    navigator.vibrate?.(12);
    // the other runner next, if it still has no order
    const other = mine.find((r) => r.k !== k && order1(r.k) === null);
    if (node !== null && other) setSteer(other.k);
  };
  const tap = (node: number) => {
    unlockSpeech();
    if (!live || !steerRunner) return raatSfx.nope();
    const si = anyStallAt(rv, node);
    if (si >= 0 && rv.stalls[si].openedBy.length > 0) return raatSfx.nope();
    void setOrder(steerRunner.k, order1(steerRunner.k) === node ? null : node);
  };
  const done = async () => {
    if (!live || myLocked) return;
    if (await send({ type: 'lock' })) raatSfx.lock();
  };

  const marks = rv.seats.map((id) => initialOf(plain(id)));
  const names = rv.seats.map((id) => name(id));
  const routes: RaatRoute[] = inPlay ? mine.filter((r) => order1(r.k) !== null).map((r) => ({ k: r.k, path: [r.node, ...routeOf(dist, rv.lanes, r.node, order1(r.k)!)] })) : [];
  const fx: RaatFx[] = rv.last && rv.last.market === rv.market && rv.last.minute === rv.minute ? rv.last.opened.map((o) => ({ key: `${rv.last!.market}-${rv.last!.minute}-${o.stall}`, stall: o.stall, each: o.each })) : [];
  const still = rv.seats.filter((id) => !rv.out.includes(id));
  const waiting = still.filter((id) => !rv.lock.locked.includes(id)).length;
  const scoreOf = (id: string) => rv.scores[id] ?? 0;
  // 2v2: what a player earned themselves, and the team banner
  const ownOf = (id: string) => rv.ownScores?.[id] ?? null;
  const teamOf = (id: string) => (teams ? rv.seats.indexOf(id) % 2 : -1);
  const myTeam = seated ? teamOf(meId) : -1;
  const banner = teams && rv.teamScores ? `${TEAM_MARKS[0]} ${rv.teamScores[0]} · ${TEAM_MARKS[1]} ${rv.teamScores[1]}` : null;
  const winTeam = teams && rv.over && rv.winnerIds.length ? (rv.teams![0].some((id) => rv.winnerIds.includes(id)) && rv.teams![1].some((id) => rv.winnerIds.includes(id)) ? 2 : teamOf(rv.winnerIds[0])) : -1;
  const stallsOf = (seat: number) => rv.stalls.filter((s) => s.openedBy.includes(seat)).length;
  const stallsText = (n: number) => `${n} ${n === 1 ? 'stall' : 'stalls'}`;
  const closedLeft = rv.stalls.filter((s) => s.openedBy.length === 0).length;
  const hasOrder = mine.some((r) => order1(r.k) !== null);

  let status = '';
  if (playing && !rv.over && rv.lock.endsAt === null) status = `Market ${rv.market} closed · next market…`;
  else if (open) {
    if (!seated || !inPlay) status = `Market ${rv.market} of ${rv.markets} · minute ${rv.minute} of ${rv.minutes}`;
    else if (myLocked) status = waiting > 0 ? `Runners on the move · waiting for ${waiting}` : 'Runners on the move';
    else if (!hasOrder) status = 'Tap a stall to send a runner';
    else status = 'Send your other runner, or press Done';
  }
  const infoMine = (
    <p className="tinfo-counts">
      <span>{`🏮 Market ${rv.market} of ${rv.markets} · ${rv.stalls.length} stalls`}</span>
      {rv.advanced && <span>⚙️ Setup stalls: 2 minutes, double pay</span>}
      {seated && <span>{`💰 ${scoreOf(meId)} so far`}</span>}
      {myTeam >= 0 && <span>{`${TEAM_MARKS[myTeam]} ${TEAM_NAMES[myTeam]} · your share ${ownOf(meId) ?? 0}`}</span>}
    </p>
  );
  const tips = teams
    ? ['Your team pools its money: four runners, one purse', 'Partners opening a stall together keep it all; two teams split it', 'Count lanes: leave a stall your partner reaches first', 'Your partner cannot see your orders: spread out']
    : ['A stall pays its rate for every minute left: open big ones early', 'Count lanes: a rival nearer to a stall gets there first', 'Send your two runners different ways', 'Two openers in one minute split the pay'];
  const rank = (id: string) => 1 + order.filter((o) => scoreOf(o) > scoreOf(id)).length;
  const placeOf = (id: string) => rv.places[id] ?? rank(id);
  const myColor = seated ? colorOf(meId) : '#f6c453';
  const share = left === null ? 0 : Math.min(1, (left * 1000) / RAAT_LOCK_MS);
  const token = (seat: number, k?: number) => (
    <i className="rb-chip-token" style={{ '--pc': seatColor(seat) } as CSSProperties}>
      {marks[seat] ?? '?'}
      {k !== undefined && <sub>{k + 1}</sub>}
    </i>
  );

  return (
    <main className={cx('table lu-table pt-table pr-wide rb-table', live && !myLocked && 'pt-my-turn')} style={{ '--turn-col': myColor } as CSSProperties}>
      <div className="lu-room rb-room" aria-hidden />
      <div className="rb-layout">
        <aside className={cx('rb-seats', order.length > 3 && 'many', order.length > 4 && 'crowd')}>
          {order.map((id, s) => {
            const pl = view.players.find((x) => x.id === id);
            const out = rv.out.includes(id);
            const locked = rv.lock.locked.includes(id);
            const place = rv.places[id];
            return (
              <RailSeat
                key={id}
                player={pl}
                goneName={plain(id)}
                color={colorOf(id)}
                turn={false}
                mine={id === meId}
                out={out && !rv.over}
                bubble={bubbleOf(id)}
                onTap={pl && id !== meId ? () => base.setTarget(pl.id) : undefined}
                big={scoreOf(id)}
                bigKey={scoreOf(id)}
                label={teams ? `${TEAM_MARKS[s % 2]} own ${ownOf(id) ?? 0}` : stallsText(stallsOf(s))}
                skin={cx('rb-seat', locked && open && 'locked')}
                icon={token(s)}
              >
                <span className="rb-seat-line">
                  {rv.over ? (
                    <em className="rb-tag">{place === 1 ? '🏆 First' : place ? `#${place}` : ''}</em>
                  ) : out ? (
                    <em className="rb-tag">👋 Left</em>
                  ) : open ? (
                    <em key={locked ? 'y' : 'n'} className={cx('rb-tick', locked && 'on')}>
                      {locked ? '✓ Locked' : '… Choosing'}
                    </em>
                  ) : null}
                </span>
              </RailSeat>
            );
          })}
        </aside>
        <div className="rb-boardwrap" ref={boardRef}>
          <div className="rb-frame">
            <MarketBoard nodes={rv.nodes} lanes={rv.lanes} stalls={rv.stalls} gates={rv.gates} runners={rv.runners} marks={marks} colors={colors} names={names} me={seated ? mySeat : -1} orders={inPlay ? orders : null} routes={routes} steer={inPlay ? steer : null} fx={fx} onTap={live ? tap : undefined} label={`Market ${rv.market}`} />
          </div>
        </div>
        <aside className="rb-side">
          {banner && (
            <p className="rb-teams" aria-label="Team scores">
              {banner}
            </p>
          )}
          <div className="rb-clock">
            <span className="rb-min">{rv.over ? 'Market closed' : `Market ${rv.market}/${rv.markets} · Minute ${rv.minute}/${rv.minutes}`}</span>
            {left !== null && inPlay && !myLocked && (
              <b className={cx('rb-secs', left <= 2 && 'low')} aria-label={`${left} seconds left`}>
                {`${left}s`}
              </b>
            )}
            <i className="rb-bar" style={{ transform: `scaleX(${left !== null && inPlay && !myLocked ? share : rv.minute / rv.minutes})` }} aria-hidden />
          </div>
          {inPlay && (
            <div className="rb-runners" role="group" aria-label="Your runners">
              {mine.map((r) => {
                const to = order1(r.k);
                const plan = to !== null ? raatPlanOf(rv, dist, r, to) : null;
                return (
                  <button key={r.k} type="button" className={cx('rb-rchip', steer === r.k && 'on', to !== null && 'set')} aria-pressed={steer === r.k} onClick={() => setSteer(r.k)}>
                    {token(mySeat, r.k)}
                    <span>
                      <b>{`Runner ${r.k + 1}`}</b>
                      <small>{plan ? planText(plan, to === r.node) : 'No order: waits'}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {inPlay && open && (
            <div className="rb-btns">
              <button type="button" className="btn rb-stop" disabled={!live || !steerRunner || order1(steerRunner.k) === null} onClick={() => steerRunner && void setOrder(steerRunner.k, null)}>
                ✋ Stop
              </button>
              <button type="button" className={cx('btn primary rb-done', myLocked && 'done')} disabled={!live || myLocked} onClick={() => void done()}>
                {myLocked ? '✓ Locked' : 'Done'}
              </button>
            </div>
          )}
          {!inPlay && !rv.over && <p className="rb-note">{seated ? 'Your runners left the market' : `${closedLeft} stalls still closed`}</p>}
          <ol className="rb-log" aria-label="Last openings">
            {log.length === 0 && <li className="rb-log-empty">Stalls pay rate × minutes left</li>}
            {log.map((x) => (
              <li key={x.key} className={x.tone}>
                {x.seats.map((s, j) => (
                  <i key={j} className="rb-dot" style={{ '--pc': seatColor(s) } as CSSProperties} aria-hidden />
                ))}
                <span>{x.text}</span>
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
        mine={live && !myLocked}
        infoMine={infoMine}
        tips={tips}
        leaveWhat={teams ? 'Your runners leave the market; your money stays with your team and your partner plays on alone' : 'Your runners leave the market; your money stays'}
        kickWhat={teams ? 'Their runners leave the market; their money stays with their team' : 'Their runners leave the market; their money stays'}
        watchNote="👀 Watching · you'll play next game"
        myIcon={token(seated ? mySeat : 0)}
        youAre={seated ? { color: myColor, name: myTeam >= 0 ? TEAM_NAMES[myTeam] : RAAT_COLOR_NAMES[mySeat % RAAT_COLOR_NAMES.length] } : undefined}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={(id) => colorOf(id)} line={(id) => (teams ? `💰 own ${ownOf(id) ?? 0}` : `💰 ${scoreOf(id)}`)} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && (
                <div className="rb-over-recap">
                  {winTeam >= 0 && <p className="rb-over-line rb-over-team">{winTeam === 2 ? '🤝 Tie' : `🏆 ${TEAM_NAMES[winTeam]} wins`}</p>}
                  {banner && <p className="rb-over-line rb-teams">{banner}</p>}
                  <p className="rb-over-line">{`🏮 ${rv.markets === 1 ? '1 market' : `${rv.markets} markets`} played`}</p>
                </div>
              )}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
