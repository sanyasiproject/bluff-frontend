// The Bandar Aaya! table (Wide): kids on the left, the courtyard on felt in the middle, the clock, my move, the banana, Lock in and the log on the right
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-bandar-yard.css';
import '../../styles/land-bandar.css';
import '../../styles/land-bandar-ui.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { confettiAt, reducedMotion } from '../../lib/motion';
import { useOverHold } from '../../lib/overHold';
import { unlockSpeech } from '../../lib/speech';
import { useTapAgainToPlace } from '../../lib/tapPlace';
import { useTimeouts } from '../../lib/useTimeouts';
import { BANDAR_LOCK_MS, bandarKidStep, type BandarView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { BANDAR_COLOR_NAMES, bandarColor, bandarPlan, duoOf, initialOf, MOVE_ARROWS, MOVE_NAMES, moveTargets, nextMonkeyAfter, planHint, useBandarLog, useLockLeft, usePrevKids } from './bits';
import { BandarYard, type BandarPop } from './BandarYard';
import { bandarSfx } from './sounds';

export function BandarTable(props: TableProps) {
  const bv = props.view.plugged?.kind === 'bandar' ? props.view.plugged.bandar : null;
  if (!bv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Opening the courtyard…</p>
      </main>
    );
  }
  return <BandarInner {...props} bv={bv} />;
}

function BandarInner({ view, actions, bubbles, auth, notes = [], bv }: TableProps & { bv: BandarView }) {
  const order = useSeatOrder(view, bv.seats);
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, bubbleOf, show } = base;
  const tm = useTimeouts();
  const overReady = useOverHold(view, false, 3200);
  const meId = view.meId;
  const people = [...view.players, ...view.leftPlayers];
  const plain = (id: string) => people.find((p) => p.id === id)?.name ?? '?';
  // 2v2: kids, gates and seats take their team's colour
  const duo = duoOf(bv, meId);
  const colorOf = (id: string | null | undefined) => duo.paint(id, bandarColor(bv.seats.indexOf(id ?? '')));
  const seatColors = bv.seats.map((id) => colorOf(id));
  const nameOf = (s: number) => name(bv.seats[s]);
  const mySeat = bv.seats.indexOf(meId);
  const mateSeat = duo.partner ? bv.seats.indexOf(duo.partner) : -1;
  const seated = !!me && mySeat >= 0;
  const myKid = seated ? bv.kids[mySeat] : null;
  const inPlay = seated && !!myKid && myKid.cell >= 0 && !bv.out.includes(meId) && !bv.over;
  const myLocked = bv.myLock !== null || bv.lock.locked.includes(meId);
  const open = playing && !bv.over && bv.lock.endsAt !== null;
  const [busy, setBusy] = useState(false);
  const live = open && inPlay && !myLocked && !busy;
  const targets = useMemo(() => (live ? moveTargets(bv, mySeat) : new Map<number, number>()), [live, bv.round, myKid?.cell]);
  const [move, setMove] = useState<number | null>(null);
  const [banana, setBanana] = useState(false);
  const [again] = useTapAgainToPlace();
  const left = useLockLeft(bv.lock);
  const log = useBandarLog(bv, nameOf);
  const prevKids = usePrevKids(bv);
  const [pops, setPops] = useState<{ key: number; list: BandarPop[] } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  // a new round starts clean
  useEffect(() => {
    setMove(null);
    setBanana(false);
  }, [bv.round]);

  // the last three seconds tick while I still have to choose
  useEffect(() => {
    if (live && left !== null && left > 0 && left <= 3) bandarSfx.tick(left === 1);
  }, [left]);

  // a reveal: everyone hops, then mangoes, snatches, squabbles; pops on the yard and a banner when it's about me
  const seen = useRef(bv.last?.round ?? 0);
  useEffect(() => {
    const l = bv.last;
    if (!l || l.round === seen.current) return;
    seen.current = l.round;
    bandarSfx.hop();
    const list: BandarPop[] = [];
    bv.seats.forEach((id, s) => {
      const from = prevKids[s] ?? -1;
      const mv = l.moves[id];
      const spot = from >= 0 && mv !== undefined ? bandarKidStep(bv.size, bv.trees, from, mv) : -1;
      if (l.bananas.includes(id) && from >= 0) list.push({ cell: from, text: '🍌', tone: 'gold' });
      if (id in l.caught && spot >= 0) list.push({ cell: spot, text: l.caught[id] > 0 ? `−${l.caught[id]}` : '🐒', tone: 'bad' });
      else if (l.picked[id] && bv.kids[s].cell >= 0) list.push({ cell: bv.kids[s].cell, text: '+1', tone: 'good' });
    });
    if (list.length) tm.later(() => setPops({ key: l.round, list }), 380);
    if (l.bananas.length) bandarSfx.banana();
    tm.later(() => {
      if (Object.keys(l.caught).length) bandarSfx.snatch();
      else if (Object.keys(l.picked).length) bandarSfx.mango();
      if (l.squabbles > 0) tm.later(() => bandarSfx.squabble(), 200);
      if (l.newMonkey) tm.later(() => bandarSfx.newMonkey(), 500);
    }, 420);
    if (seated && meId in l.caught) show({ text: 'Bandar aaya! You got caught', sub: l.caught[meId] > 0 ? `A monkey snatched ${l.caught[meId]} · back to your gate` : 'Back to your gate', tone: 'red' }, 450, 1900);
    else if (seated && l.picked[meId]) show({ text: 'You picked a mango 🥭', tone: 'good' }, 450, 1300);
    else if (seated && duo.partner && duo.partner in l.caught) show({ text: 'Your partner got caught 🐒', tone: 'info' }, 450, 1500);
    else if (l.newMonkey) show({ text: 'One more monkey joins 🐒', tone: 'info' }, 450, 1500);
  }, [bv.last?.round]);

  // the end: confetti over the yard for the winners
  const wasOver = useRef(bv.over);
  useEffect(() => {
    if (!bv.over || wasOver.current) return;
    wasOver.current = true;
    if (!view.stopped && bv.winnerIds.includes(meId) && !reducedMotion()) tm.later(() => confettiAt(boardRef.current, { count: 70, spread: 1.2 }), 700);
  }, [bv.over]);

  // one lock at a time, even when a tap and a click land together
  const sending = useRef(false);
  const lock = async (k: number) => {
    if (!live || sending.current) return;
    unlockSpeech();
    sending.current = true;
    setBusy(true);
    const throwIt = banana && !!myKid?.banana;
    const ok = await actions.gameMove({ kind: 'bandar', move: { type: 'lock', move: k, ...(throwIt ? { banana: true } : {}) } });
    sending.current = false;
    setBusy(false);
    if (!ok) return;
    bandarSfx.lock();
    navigator.vibrate?.(20);
  };
  const pick = (k: number) => {
    unlockSpeech();
    if (!live) return;
    if (move === k) return again ? void lock(k) : undefined;
    setMove(k);
    bandarSfx.pick();
  };
  const tap = (cell: number) => {
    const k = targets.get(cell);
    if (k === undefined) return bandarSfx.nope();
    pick(k);
  };

  const plan = live && move !== null ? bandarPlan(bv, mySeat, move, banana, mateSeat) : null;
  const lockedPlan = open && bv.myLock && mySeat >= 0 ? bandarPlan(bv, mySeat, bv.myLock.move, bv.myLock.banana, mateSeat) : null;
  const shown = plan ?? lockedPlan;
  const hint = plan ? planHint(plan) : null;
  const marks = bv.seats.map((id) => initialOf(plain(id)));
  const waiting = bv.seats.filter((id, s) => bv.kids[s].cell >= 0 && !bv.out.includes(id) && !bv.lock.locked.includes(id)).length;
  const scoreOf = (id: string) => bv.scores[id] ?? 0;
  const mangoText = (n: number) => `${n} ${n === 1 ? 'mango' : 'mangoes'}`;
  const grow = nextMonkeyAfter(bv);

  let status = '';
  if (open) {
    if (!seated) status = `Round ${bv.round} of ${bv.rounds}: everyone moves in secret`;
    else if (!inPlay) status = `Round ${bv.round} of ${bv.rounds}`;
    else if (myLocked) status = waiting > 0 ? `Locked · waiting for ${waiting} more` : 'Locked · revealing';
    else status = hint ?? 'Pick a move: tap a glowing square';
  }
  const infoMine = (
    <p className="tinfo-counts">
      <span>{`🐒 ${bv.monkeys.length} monkeys · ${bv.rounds} rounds`}</span>
      {seated && <span>{`🥭 ${mangoText(duo.own(meId) ?? scoreOf(meId))}`}</span>}
    </p>
  );
  const tips = ['Stay a little less near than a friend: monkeys chase the nearest kid', 'Lure monkeys onto each other: two on one square squabble', 'Save the banana for when monkeys close in on you', 'Ties go to the kid with more mangoes: leaders get chased'];
  const placeOf = (id: string) => bv.places[id] ?? 1 + order.filter((o) => scoreOf(o) > scoreOf(id)).length;
  const myColor = seated ? colorOf(meId) : '#f6c453';
  const lockText = myLocked ? '🔒 Locked in' : busy ? 'Locking…' : 'Lock in';
  const share = left === null ? 0 : Math.min(1, (left * 1000) / BANDAR_LOCK_MS);
  const pad = MOVE_ARROWS.map((a, k) => ({ a, k, can: [...targets.values()].includes(k) }));

  return (
    <main className={cx('table lu-table pt-table pr-wide bn-table', live && 'pt-my-turn')} style={{ '--turn-col': myColor } as CSSProperties}>
      <div className="lu-room bn-room" aria-hidden />
      <div className="bn-layout">
        <aside className={cx('bn-seats', order.length > 3 && 'many', order.length > 4 && 'crowd', duo.on && 'duo')}>
          {order.map((id, s) => {
            const pl = view.players.find((x) => x.id === id);
            const out = bv.kids[s].cell < 0 || bv.out.includes(id);
            const done = bv.lock.locked.includes(id);
            const place = bv.places[id];
            return (
              <RailSeat
                key={id}
                player={pl}
                goneName={plain(id)}
                color={colorOf(id)}
                turn={false}
                mine={id === meId}
                out={out && !bv.over}
                bubble={bubbleOf(id)}
                onTap={pl && id !== meId ? () => base.setTarget(pl.id) : undefined}
                big={scoreOf(id)}
                bigKey={scoreOf(id)}
                label={duo.on ? 'team' : scoreOf(id) === 1 ? 'mango' : 'mangoes'}
                skin={cx('bn-seat', done && open && 'locked')}
                icon={<i className="bn-chip-token" style={{ '--pc': colorOf(id) } as CSSProperties}>{marks[s]}</i>}
              >
                <span className="bn-seat-line">
                  {duo.on && <em className="bn-tag own">{`${duo.mark(id)} own ${duo.own(id) ?? 0}`}</em>}
                  {bv.over ? (
                    <em className="bn-tag">{place === 1 ? '🏆 First' : place ? `#${place}` : ''}</em>
                  ) : out ? (
                    <em className="bn-tag">👋 Left</em>
                  ) : (
                    <>
                      <em className={cx('bn-ban', !bv.kids[s].banana && 'used')} aria-label={bv.kids[s].banana ? 'Banana ready' : 'Banana used'}>
                        🍌
                      </em>
                      {open && (
                        <em key={done ? 'y' : 'n'} className={cx('bn-tick', done && 'on')} aria-label={duo.on ? (done ? 'Locked' : 'Choosing') : undefined}>
                          {/* 2v2: the own tag shares the line, so just the mark */}
                          {duo.on ? (done ? '✓' : '…') : done ? '✓ Locked' : '… Choosing'}
                        </em>
                      )}
                    </>
                  )}
                </span>
              </RailSeat>
            );
          })}
        </aside>
        <div className="bn-boardwrap" ref={boardRef}>
          <div className={cx('bn-frame', live && plan?.caught && 'warn')}>
            <BandarYard
              size={bv.size}
              trees={bv.trees}
              gates={bv.gates}
              homes={bv.homes}
              mangoes={bv.mangoes}
              kids={bv.kids}
              monkeys={bv.monkeys}
              colors={seatColors}
              marks={marks}
              me={seated ? mySeat : -1}
              targets={live ? targets : undefined}
              sel={shown?.dest ?? null}
              ghosts={shown?.next ?? null}
              danger={shown?.caught}
              pinFrom={(plan ? banana : !!bv.myLock?.banana) && myKid ? myKid.cell : null}
              pops={pops}
              onTap={tap}
            />
          </div>
        </div>
        <aside className="bn-side">
          <div className="bn-clock">
            <span className="bn-turn">{bv.over ? 'Final yard' : `Round ${bv.round} / ${bv.rounds}`}</span>
            {left !== null && (
              <b className={cx('bn-secs', left <= 3 && 'low')} aria-label={`${left} seconds left`}>
                {`${left}s`}
              </b>
            )}
            {left !== null && <i className="bn-bar" style={{ transform: `scaleX(${share})` }} aria-hidden />}
          </div>
          {duo.banner && <p className="bn-teams">{duo.banner}</p>}
          {!bv.over && <p className="bn-grow">{grow !== null ? `🐒 ${bv.monkeys.length} monkeys · one more after round ${grow}` : `🐒 ${bv.monkeys.length} monkeys`}</p>}
          {seated && inPlay && open && (
            <>
              <div className={cx('bn-pick', live && move !== null && 'on', plan?.caught && 'bad')}>
                {plan ? <b>{hint}</b> : lockedPlan ? <b>{`🔒 ${MOVE_NAMES[bv.myLock!.move]}${bv.myLock!.banana ? ' + 🍌' : ''}`}</b> : <small>{myLocked ? 'Your move is locked. Everyone moves together' : 'Tap a glowing square or an arrow, then Lock in'}</small>}
              </div>
              <div className="bn-controls">
                <div className="bn-pad" role="group" aria-label="Your move">
                  {pad.map((p) => (
                    <button key={p.k} type="button" className={cx('bn-padkey', move === p.k && live && 'on')} disabled={!live || !p.can} aria-label={`Move ${MOVE_NAMES[p.k]}`} aria-pressed={move === p.k} onClick={() => pick(p.k)}>
                      {p.a}
                    </button>
                  ))}
                </div>
                <button type="button" className={cx('bn-banana', banana && 'on')} disabled={!live || !myKid?.banana} aria-pressed={banana} onClick={() => setBanana(!banana)}>
                  <span>🍌</span>
                  <small>{!myKid?.banana ? 'Used' : banana ? 'Throw!' : 'Banana'}</small>
                </button>
              </div>
              <button type="button" className={cx('btn primary block bn-lock', myLocked && 'done')} disabled={!live || move === null} onClick={() => move !== null && void lock(move)}>
                {lockText}
              </button>
            </>
          )}
          <p className="bn-rule">🐒 Monkeys chase the nearest kid. Ties: more mangoes, then lower seat</p>
          <ol className="bn-log" aria-label="Last rounds">
            {log.length === 0 && <li className="bn-log-empty">Everyone moves at once, then every monkey steps</li>}
            {log.map((r) => (
              <li key={r.round}>
                <b>{`Round ${r.round}`}</b>
                {r.items.map((x, i) => (
                  <span key={i} style={{ '--pc': seatColors[x.seat] } as CSSProperties}>
                    {x.text}
                  </span>
                ))}
                {r.notes.map((t) => (
                  <span key={t} className="note">
                    {t}
                  </span>
                ))}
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
        leaveWhat="Your kid leaves the courtyard and keeps the mangoes for last place"
        kickWhat="Their kid leaves the courtyard"
        watchNote="👀 Watching · you'll play next game"
        myIcon={<i className="bn-chip-token" style={{ '--pc': myColor } as CSSProperties}>{seated ? marks[mySeat] : '?'}</i>}
        youAre={seated ? { color: myColor, name: duo.chip(meId) ?? BANDAR_COLOR_NAMES[mySeat % BANDAR_COLOR_NAMES.length] } : undefined}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={(id) => colorOf(id)} line={(id) => (duo.on ? `${duo.mark(id)} own ${mangoText(duo.own(id) ?? 0)}` : mangoText(scoreOf(id)))} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && duo.endLine && <p className="bn-endteam">{`${duo.endLine} · ${duo.banner}`}</p>}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
