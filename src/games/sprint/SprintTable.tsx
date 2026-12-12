// The Sadak Sprint table: a bending three-lane road scrolling right to left (my car a quarter in, the others as ghosts, each with its live place), seats down the left in race order, the race map on top, speed, nitro gauge and 💨 Nitro on the right
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-arcade.css';
import '../../styles/land-sprint.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { cx } from '../../lib/cards';
import { plural } from '../../lib/common';
import { reducedMotion } from '../../lib/motion';
import { unlockAudio } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useNow } from '../../lib/useNow';
import { useTimeouts } from '../../lib/useTimeouts';
import { SPRINT_LENGTHS, type SprintInput, type SprintView } from '../../types';
import { ArcadeSeat } from '../fruit/ArcadeSeat';
import { useServerClock } from '../fruit/clock';
import type { TableProps } from '../registry';
import { useOverReady, usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import type { DriveEvents } from './drive';
import { courseOf, kmh, ordinal, placesOf, raceTime } from './lib';
import type { Geo, Look } from './paint';
import { Road } from './Road';
import { engine, sprintSfx } from './sounds';
import { useRace, type Frame } from './useRace';

/** a finger moving this far up or down is a swipe */
const SWIPE_PX = 28;
const LEN_TEXT: Record<string, string> = { short: 'Short race', normal: 'Normal race', long: 'Long race' };

export function SprintTable(props: TableProps) {
  const sv = props.view.plugged?.kind === 'sprint' ? props.view.plugged.sprint : null;
  if (!sv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Clearing the road…</p>
      </main>
    );
  }
  return <SprintInner {...props} sv={sv} />;
}

function SprintInner({ view, actions, bubbles, auth, notes = [], sv }: TableProps & { sv: SprintView }) {
  const order = useSeatOrder(view, Object.keys(sv.cars));
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, colorOf, bubbleOf } = base;
  const clock = useServerClock();
  clock.sample(sv.now);
  const overReady = useOverReady(view);
  const tm = useTimeouts();
  useNow(250);
  const reduced = useMemo(() => reducedMotion(), []);
  const meId = view.meId;
  const mine = !!me && !!sv.cars[meId];
  const people = [...view.players, ...view.leftPlayers];
  const svRef = useRef(sv);
  svRef.current = sv;

  // sounds and a buzz for what my own car runs into (fired as my car is stepped here)
  const ev = useMemo<DriveEvents>(
    () => ({
      hit(kind) {
        if (kind === 'oil') sprintSfx.skid();
        else sprintSfx.hit(kind);
        navigator.vibrate?.(kind === 'pit' ? 140 : 70);
      },
      can() {
        sprintSfx.can();
      },
      finish(tick) {
        const v = svRef.current;
        const ahead = Object.entries(v.cars).filter(([id, c]) => id !== meId && c.finish !== null && c.finish < tick).length;
        sprintSfx.finish(ahead === 0);
        engine.set(0);
      },
    }),
    [meId],
  );
  const send = (i: SprintInput) => actions.gameMoveQuiet({ kind: 'sprint', move: { type: 'input', tick: i.tick, lane: i.lane, boost: i.boost } });
  const race = useRace(sv, meId, mine, clock, send, ev, order);
  // the race map: the whole course with its bends, start to 🏁
  const course = useMemo(() => courseOf(race.bend, sv.length), [race.bend, sv.length]);
  const car = race.driver.car;
  const myFin = mine ? (car.finish ?? sv.cars[meId]?.finish ?? null) : null;
  const canDrive = mine && playing && sv.phase !== 'over' && view.phase !== 'over' && myFin === null;

  // the last painted frame: seats and status read it a few times a second
  const lastFrame = useRef<Frame | null>(null);
  const geoRef = useRef<Geo | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const speedRef = useRef<HTMLElement>(null);
  const fuelRef = useRef<HTMLElement>(null);
  const sideRef = useRef<HTMLElement>(null);
  const pins = useRef<Record<string, HTMLElement | null>>({});
  const boosted = useRef(false);
  const engAt = useRef(0);
  const [hold, setHold] = useState(false);
  const [drove, setDrove] = useState(false);
  // the live places as last drawn: a change re-renders the seats in the new order
  const rankSig = useRef('');
  const [, setRankSig] = useState('');

  const look: Look = { items: race.items, length: sv.length, colorOf, bend: race.bend, meId, reduced, took: race.driver.took };

  // every frame: the gauge, the race map dots (place and spot), the nitro whoosh and the engine follow the race
  const onFrame = (f: Frame, g: Geo) => {
    lastFrame.current = f;
    geoRef.current = g;
    const m = f.me;
    const s = String(m ? kmh(m.speed) : 0);
    if (speedRef.current && speedRef.current.textContent !== s) speedRef.current.textContent = s;
    if (fuelRef.current) fuelRef.current.style.transform = `scaleY(${(f.fuel / 100).toFixed(3)})`;
    sideRef.current?.classList.toggle('boost', !!m?.boost);
    sideRef.current?.classList.toggle('empty', !!m && f.fuel <= 0);
    for (const id of order) {
      const el = pins.current[id];
      const r = m && id === meId ? m : f.cars.find((c) => c.id === id);
      if (!el || !r) continue;
      const [x, y] = course.at(r.d);
      el.style.transform = `translate(${x.toFixed(2)}%, ${y.toFixed(2)}%)`;
      const num = el.firstElementChild;
      const n = String(f.rank[id] ?? '');
      if (num && num.textContent !== n) num.textContent = n;
    }
    const sig = order.map((id) => f.rank[id]).join();
    if (sig !== rankSig.current) {
      rankSig.current = sig;
      setRankSig(sig);
    }
    if (m?.boost && !boosted.current) sprintSfx.nitro();
    boosted.current = !!m?.boost;
    const pnow = performance.now();
    if (pnow - engAt.current > 120) {
      engAt.current = pnow;
      engine.set(m && m.finish === null && f.tf > 0 && view.phase !== 'over' ? m.speed : 0);
    }
  };
  useEffect(() => () => engine.stop(), []);

  const steer = (dir: number) => {
    if (race.control(race.driver.wanted().lane + dir, null)) setDrove(true);
  };
  const nitro = (on: boolean) => {
    race.control(null, on);
    setHold(on);
  };
  const ctl = useRef({ steer, nitro });
  ctl.current = { steer, nitro };

  // keyboard: ↑/↓ or W/S change lane, Space held is nitro
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const down = e.type === 'keydown';
      if (!down && k === ' ') {
        ctl.current.nitro(false);
        if (!el?.closest?.('input, textarea') && !document.querySelector('.backdrop')) e.preventDefault();
        return;
      }
      if (el?.closest?.('input, textarea') || document.querySelector('.backdrop')) return;
      if (k === 'ArrowUp' || k === 'w' || k === 'ArrowDown' || k === 's') {
        e.preventDefault();
        if (down && !e.repeat) {
          unlockAudio();
          ctl.current.steer(k === 'ArrowUp' || k === 'w' ? -1 : 1);
        }
      } else if (k === ' ') {
        e.preventDefault();
        if (!down) ctl.current.nitro(false);
        else if (!e.repeat) {
          unlockAudio();
          ctl.current.nitro(true);
        }
      }
    };
    const blur = () => ctl.current.nitro(false);
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);
    window.addEventListener('blur', blur);
    return () => (window.removeEventListener('keydown', key), window.removeEventListener('keyup', key), window.removeEventListener('blur', blur));
  }, []);

  // touch the road: the top half moves up a lane, the bottom half down; a swipe the other way wins
  const gesture = useRef<{ id: number; y: number; lane: number; dir: number; done: boolean } | null>(null);
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (!canDrive || gesture.current) return;
    if ((e.target as HTMLElement).closest('button, a, input, .sr-side')) return;
    unlockAudio();
    unlockSpeech();
    const el = stageRef.current!;
    const y = e.clientY - el.getBoundingClientRect().top;
    const g = geoRef.current;
    const dir = y < (g ? g.top + g.laneH * 1.5 : el.clientHeight / 2) ? -1 : 1;
    gesture.current = { id: e.pointerId, y: e.clientY, lane: race.driver.wanted().lane, dir, done: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    steer(dir);
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const gs = gesture.current;
    if (!gs || gs.id !== e.pointerId || gs.done) return;
    const dy = e.clientY - gs.y;
    if (Math.abs(dy) < SWIPE_PX) return;
    gs.done = true;
    const sd = dy < 0 ? -1 : 1;
    if (sd !== gs.dir) race.control(gs.lane + sd, null);
  };
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    if (gesture.current?.id === e.pointerId) gesture.current = null;
  };

  // 3-2-1, then GO as the lights go green
  const [count, setCount] = useState<number | null>(null);
  const beeped = useRef<number | null>(null);
  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      const left = sv.startsAt - clock.now();
      const c = left > 0 ? Math.ceil(left / 1000) : left > -800 ? 0 : null;
      setCount(c);
      if (c !== null && c <= 3 && c !== beeped.current) {
        beeped.current = c;
        sprintSfx.count(c === 0);
      }
    }, 100);
    return () => window.clearInterval(t);
  }, [playing, sv.startsAt]);
  useEffect(() => {
    if (!canDrive) setHold(false);
  }, [canDrive]);

  // once the first car is home: the seconds left, ticking for those still driving
  const graceLeft = sv.endsAt !== null && sv.phase !== 'over' && view.phase !== 'over' ? Math.max(0, Math.ceil((sv.endsAt - clock.now()) / 1000)) : null;
  const ticked = useRef<number | null>(null);
  useEffect(() => {
    if (graceLeft === null || !canDrive || graceLeft > 5 || graceLeft === ticked.current) return;
    ticked.current = graceLeft;
    if (graceLeft > 0) sprintSfx.tick();
  }, [graceLeft, canDrive]);

  // someone else crossed the line: a short note over the road
  const [news, setNews] = useState<{ key: number; text: string } | null>(null);
  const homeWas = useRef(new Set(Object.keys(sv.places)));
  useEffect(() => {
    const fresh = Object.keys(sv.places).filter((id) => !homeWas.current.has(id));
    fresh.forEach((id) => homeWas.current.add(id));
    const id = fresh.find((x) => x !== meId && sv.cars[x]?.finish != null);
    if (!id || sv.phase === 'over' || view.phase === 'over') return;
    const key = Date.now();
    setNews({ key, text: `🏁 ${name(id)} finished ${ordinal(sv.places[id])}` });
    tm.later(() => setNews((n) => (n?.key === key ? null : n)), 2400);
  }, [sv.places]);

  // the live places as last drawn (the same numbers as the cars and the map): home first by their step, then by distance
  const f = lastFrame.current;
  const finOf = (id: string) => (id === meId && mine ? myFin : (sv.cars[id]?.finish ?? null));
  const rankOf = (id: string) => f?.rank[id] ?? order.indexOf(id) + 1;
  const live = [...order].sort((a, b) => rankOf(a) - rankOf(b));
  const myPlace = myFin === null ? null : (sv.places[meId] ?? 1 + order.filter((id) => id !== meId && (sv.cars[id]?.finish ?? Infinity) < myFin).length);
  const before = sv.phase === 'countdown' || clock.now() < sv.startsAt;

  let status = '';
  if (playing) {
    if (before) status = 'Get ready…';
    else if (!mine) status = graceLeft !== null ? `⏱️ Race ends in ${graceLeft}` : '👀 Watching the race';
    else if (myFin !== null) status = sv.phase === 'over' ? '' : 'Waiting for the others…';
    else if (graceLeft !== null) status = `⏱️ Race ends in ${graceLeft}`;
    else if (!drove) status = '👆 Tap top or bottom to change lane';
    else status = `🏎️ ${ordinal(rankOf(meId))} of ${order.length}`;
  }

  const leader = playing && !before && sv.phase !== 'over' ? live[0] : null;
  // a seat: its live place on a badge in the player's colour (gold ring on mine), then the time once home
  const seatOf = (id: string) => {
    const p = view.players.find((x) => x.id === id);
    const fin = finOf(id);
    const isMe = id === meId && mine;
    return (
      <ArcadeSeat
        key={id}
        player={p}
        goneName={people.find((x) => x.id === id)?.name}
        color={colorOf(id)}
        mine={id === meId}
        lead={leader === id}
        bubble={bubbleOf(id)}
        onTap={p && p.id !== meId ? () => base.setTarget(p.id) : undefined}
        tags={
          <b key={fin !== null ? 'done' : 'run'} className={cx('ar-num sr-num', fin !== null && 'done bump')}>
            <i className={cx('sr-rk', isMe && 'me')} style={{ '--c': colorOf(id) } as CSSProperties} data-no-translate>
              {rankOf(id)}
            </i>
            {fin !== null ? <small>{`🏁 ${raceTime(fin)}`}</small> : isMe && <em>You</em>}
          </b>
        }
      />
    );
  };

  const lenKey = Object.entries(SPRINT_LENGTHS).find(([, v]) => v === sv.length)?.[0] ?? 'normal';
  const infoMine = mine ? (
    <p className="tinfo-counts">
      <span>{`🛣️ ${LEN_TEXT[lenKey]} · ${sv.traffic === 'heavy' ? 'Busy road' : 'Normal road'}`}</span>
      <span>{`💥 ${plural(car.hits, 'hit')} · ⛽ ${plural(car.cans, 'can')}`}</span>
    </p>
  ) : undefined;
  const line = (id: string) => {
    const c = sv.cars[id];
    const hits = `💥 ${plural(c?.hits ?? 0, 'hit')}`;
    return c?.finish != null ? `🏁 ${raceTime(c.finish)} · ${hits}` : `Didn't finish · ${hits}`;
  };
  const places = placesOf(sv, order);

  return (
    <main className={cx('table lu-table ar-table sr-table', !mine && 'sr-watch', canDrive && 'sr-live')} style={{ '--my-col': colorOf(meId) } as CSSProperties}>
      <div className="sr-room" aria-hidden />
      <div className="ar-seats ar-left sr-seats">{live.map(seatOf)}</div>
      <div ref={stageRef} className="sr-stage" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onLostPointerCapture={onUp}>
        <Road frame={race.frame} look={look} onFrame={onFrame} />
        <div className="sr-map" aria-hidden>
          <div className="sr-map-line">
            <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
              <path className="road" d={course.path} vectorEffect="non-scaling-stroke" />
              <path className="lane" d={course.path} vectorEffect="non-scaling-stroke" />
            </svg>
            <i className="sr-map-start" />
            <i className="sr-map-flag">🏁</i>
            {order.map((id) => (
              <span key={id} ref={(el) => void (pins.current[id] = el)} className={cx('sr-pin', id === meId && mine && 'me')} style={{ '--c': colorOf(id) } as CSSProperties}>
                <i data-no-translate />
              </span>
            ))}
          </div>
        </div>
        {news && (
          <b key={news.key} className="sr-news" role="status">
            {news.text}
          </b>
        )}
        {myFin !== null && view.phase !== 'over' && (
          <div className="sr-done" role="status">
            <b>{`🏁 Finished ${ordinal(myPlace ?? 1)} · ${raceTime(myFin)}`}</b>
            {sv.phase !== 'over' && <small>Waiting for the others…</small>}
          </div>
        )}
        {canDrive && graceLeft !== null && (
          <b key={graceLeft} className={cx('sr-grace', graceLeft <= 5 && 'low')} role="timer">
            {`Race ends in ${graceLeft}`}
          </b>
        )}
      </div>
      {mine && (
        <aside ref={sideRef} className="sr-side">
          <div className="sr-gauge">
            <b ref={speedRef} className="sr-kmh">
              0
            </b>
            <small>km/h</small>
            <span className="sr-fuel">
              <i ref={fuelRef} />
            </span>
            <small className="sr-fuel-lbl">Nitro</small>
          </div>
          <button
            className={cx('sr-nitro', hold && 'on')}
            disabled={!canDrive}
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture?.(e.pointerId);
              unlockAudio();
              nitro(true);
            }}
            onPointerUp={() => nitro(false)}
            onPointerCancel={() => nitro(false)}
            onLostPointerCapture={() => nitro(false)}
            onContextMenu={(e) => e.preventDefault()}
          >
            <span aria-hidden>💨</span>
            <b>Nitro</b>
          </button>
        </aside>
      )}
      {count !== null && playing && (
        <div key={count} className={cx('ar-count', count === 0 && 'go')} aria-live="assertive">
          {count === 0 ? 'GO!' : count}
        </div>
      )}
      {view.phase === 'over' && !overReady && <div className="ar-count go ar-end">🏁 Race over</div>}
      <PartyChrome
        view={view}
        actions={actions}
        auth={auth}
        notes={notes}
        base={base}
        status={status}
        mine={canDrive && !drove && !before}
        infoMine={infoMine}
        tips={TIPS}
        leaveWhat="Your car leaves the race"
        kickWhat="Their car leaves the race"
        watchNote="👀 Watching · you'll race next game"
        over={overReady && <PartyOver view={view} ids={order} placeOf={(id) => places[id] ?? order.length} colorOf={colorOf} line={line} onNext={() => base.setOverSeen(true)} />}
      />
    </main>
  );
}

const TIPS = [
  'Tap the top or bottom half of the road to change lane (or swipe; ↑ ↓ on a keyboard)',
  'Hold 💨 Nitro (Space on a keyboard) to boost; glowing cans fill it up',
  'Cones and potholes slow you down; oil spins you for a second',
  'The other cars are ghosts: drive straight through them',
  'The number on each car is its place in the race; the map on top shows where everyone is',
  'Once someone finishes, everyone else has 15 seconds',
];
