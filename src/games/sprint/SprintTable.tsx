// The Sadak Sprint table: a straight three-lane road scrolling right to left (my car a quarter in, the others as ghosts, each with its live place), a thin race path along the top, a small standings list top-left and km/h bottom-left; on the right a hold-down Gas pedal, and in Super powers the Power button and 💨 Nitro with its tank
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
import { levelOf, SPRINT_LENGTHS, type GameLookChoice, type SprintHeld, type SprintInput, type SprintView } from '../../types';
import { gameLookOf, useGameLook } from '../../lib/gameLooks';
import { useServerClock } from '../fruit/clock';
import type { TableProps } from '../registry';
import { useOverReady, usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import type { DriveEvents } from './drive';
import { Board } from './Board';
import { kmh, ordinal, placesOf, raceTime } from './lib';
import type { Geo, Look } from './paint';
import { Road } from './Road';
import { engine, sprintSfx } from './sounds';
import { useRace, type Frame } from './useRace';

/** a finger moving this far up or down is a swipe */
const SWIPE_PX = 28;
const LEN_TEXT: Record<string, string> = { short: 'Short race', normal: 'Normal race', long: 'Long race' };
/** the kept powers' icons (the Power button), and the pop over my car when I pick one up */
const ICON: Record<SprintHeld, string> = { shield: '🛡️', jump: '🦘', turbo: '🚀' };
const READY: Record<SprintHeld, string> = { shield: '🛡️ Shield ready', jump: '🦘 Jump ready', turbo: '🚀 Turbo ready' };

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
  // Super powers: cans on the road, the nitro tank and button; Normal has none of them
  const powers = sv.mode === 'powers';
  const svRef = useRef(sv);
  svRef.current = sv;
  // a short pop over my car: the power I just took, or my shield saving me
  const [pop, setPop] = useState<{ key: number; text: string } | null>(null);
  const popUp = (text: string) => {
    const key = performance.now();
    setPop({ key, text });
    tm.later(() => setPop((p) => (p?.key === key ? null : p)), 1100);
  };
  const popRef = useRef(popUp);
  popRef.current = popUp;

  // sounds and a buzz for what my own car runs into (fired as my car is stepped here)
  const ev = useMemo<DriveEvents>(
    () => ({
      hit(kind) {
        if (kind === 'oil') sprintSfx.skid();
        else sprintSfx.hit(kind);
        navigator.vibrate?.(kind === 'pit' ? 140 : 70);
      },
      can(_item, kind) {
        sprintSfx.can();
        navigator.vibrate?.(30);
        popRef.current(kind === 'nitro' ? '⛽ Nitro!' : READY[kind]);
      },
      use(kind) {
        sprintSfx.use(kind);
        navigator.vibrate?.(40);
      },
      block() {
        sprintSfx.block();
        popRef.current('🛡️ Saved!');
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
  const send = (i: SprintInput) => actions.gameMoveQuiet({ kind: 'sprint', move: { type: 'input', tick: i.tick, lane: i.lane, boost: i.boost, gas: i.gas, use: i.use } });
  const race = useRace(sv, meId, mine, clock, send, ev, order);
  const car = race.driver.car;
  const myFin = mine ? (car.finish ?? sv.cars[meId]?.finish ?? null) : null;
  const canDrive = mine && playing && sv.phase !== 'over' && view.phase !== 'over' && myFin === null;

  // the last painted frame: the standings and status read it a few times a second
  const lastFrame = useRef<Frame | null>(null);
  const geoRef = useRef<Geo | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const speedRef = useRef<HTMLElement>(null);
  const powRef = useRef<HTMLElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const fuelRef = useRef<HTMLElement>(null);
  const sideRef = useRef<HTMLElement>(null);
  const popAt = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLElement>(null);
  const pins = useRef<Record<string, HTMLElement | null>>({});
  const boosted = useRef(false);
  const engAt = useRef(0);
  const [hold, setHold] = useState(false);
  const [gasOn, setGasOn] = useState(false);
  // my kept power, as last drawn (the Power button shows it)
  const [held, setHeld] = useState<SprintHeld | null>(null);
  const [drove, setDrove] = useState(false);
  // the live places as last drawn: a change re-renders the standings in the new order
  const rankSig = useRef('');
  const [, setRankSig] = useState('');

  // everyone's car design (mine from this phone at once, the others' from the room)
  const myLook = useGameLook('sprint', auth.user ? levelOf(auth.user.stats) : 1);
  const looks = useMemo(() => {
    const m = new Map<string, GameLookChoice>(order.map((id) => [id, gameLookOf(view.players, 'sprint', id)]));
    m.set(meId, myLook);
    return m;
  }, [view.players, order.join(), meId, myLook]);
  const look: Look = { items: race.items, length: sv.length, colorOf, lookOf: (id) => looks.get(id) ?? {}, meId, reduced, took: race.driver.took };

  // every frame: km/h (gold on Gas, blue on Nitro or Turbo), my powers, the nitro tank, the Power button, the race path dots, the pop over my car, the nitro whoosh and the engine follow the race
  const onFrame = (f: Frame, g: Geo) => {
    lastFrame.current = f;
    geoRef.current = g;
    const m = f.me;
    const s = String(m ? kmh(m.speed) : 0);
    if (speedRef.current && speedRef.current.textContent !== s) speedRef.current.textContent = s;
    hudRef.current?.classList.toggle('boost', !!m && (m.boost || m.turbo));
    hudRef.current?.classList.toggle('gas', !!m && f.gas && !m.boost && !m.turbo);
    const pw = m ? `${m.shield > 0 ? '🛡️' : ''}${m.air > 0 ? '🦘' : ''}${m.turbo ? '🚀' : ''}` : '';
    if (powRef.current && powRef.current.textContent !== pw) powRef.current.textContent = pw;
    if (fuelRef.current) fuelRef.current.style.transform = `scaleX(${(f.fuel / 100).toFixed(3)})`;
    if (f.held !== held) setHeld(f.held);
    // the race path: every car's share of the course, mine also as a gold trail
    for (const id of order) {
      const el = pins.current[id];
      const r = m && id === meId ? m : f.cars.find((c) => c.id === id);
      if (!el || !r) continue;
      const k = Math.max(0, Math.min(1, r.d / sv.length));
      el.style.transform = `translateX(${(k * 100).toFixed(2)}%)`;
      if (m && id === meId && trailRef.current) trailRef.current.style.transform = `scaleX(${k.toFixed(4)})`;
      const num = el.firstElementChild;
      const n = String(f.rank[id] ?? '');
      if (num && num.textContent !== n) num.textContent = n;
    }
    sideRef.current?.classList.toggle('boost', !!m?.boost);
    sideRef.current?.classList.toggle('empty', !!m && f.fuel <= 0);
    if (m && popAt.current) popAt.current.style.transform = `translate(${(g.front - g.carL / 2).toFixed(1)}px, ${(g.top + g.laneH * (0.5 + m.x / 100) - g.carW * 0.6).toFixed(1)}px)`;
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
    if (race.control({ lane: race.driver.wanted().lane + dir })) setDrove(true);
  };
  // Normal races have no Nitro and no Power
  const nitro = (on: boolean) => {
    if (!powers) return;
    race.control({ boost: on });
    setHold(on);
  };
  const gas = (on: boolean) => {
    race.control({ gas: on });
    setGasOn(on);
  };
  const usePower = () => {
    if (powers) race.control({ use: true });
  };
  const ctl = useRef({ steer, nitro, gas, usePower });
  ctl.current = { steer, nitro, gas, usePower };

  // keyboard: ↑/↓ or W/S change lane, → or D held is Gas, Space held is Nitro, E or Enter uses the kept power
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const down = e.type === 'keydown';
      const typing = !!el?.closest?.('input, textarea') || !!document.querySelector('.backdrop');
      // letting go always lets go
      if (!down && (k === ' ' || k === 'ArrowRight' || k === 'd')) {
        if (k === ' ') ctl.current.nitro(false);
        else ctl.current.gas(false);
        if (!typing) e.preventDefault();
        return;
      }
      if (typing) return;
      const hold = (fn: (on: boolean) => void) => {
        e.preventDefault();
        if (down && !e.repeat) {
          unlockAudio();
          fn(true);
        }
      };
      if (k === 'ArrowUp' || k === 'w' || k === 'ArrowDown' || k === 's') {
        e.preventDefault();
        if (down && !e.repeat) {
          unlockAudio();
          ctl.current.steer(k === 'ArrowUp' || k === 'w' ? -1 : 1);
        }
      } else if (k === 'ArrowRight' || k === 'd') hold(ctl.current.gas);
      else if (k === ' ' && svRef.current.mode === 'powers') hold(ctl.current.nitro);
      else if ((k === 'e' || (k === 'Enter' && !el?.closest?.('button, a'))) && svRef.current.mode === 'powers') {
        e.preventDefault();
        if (down && !e.repeat) ctl.current.usePower();
      }
    };
    const blur = () => (ctl.current.nitro(false), ctl.current.gas(false));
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
    if (sd !== gs.dir) race.control({ lane: gs.lane + sd });
  };
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    if (gesture.current?.id === e.pointerId) gesture.current = null;
  };

  // a button held down: on while the finger stays on it
  const holdProps = (fn: (on: boolean) => void) => ({
    onPointerDown: (e: RPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      unlockAudio();
      fn(true);
    },
    onPointerUp: () => fn(false),
    onPointerCancel: () => fn(false),
    onLostPointerCapture: () => fn(false),
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  });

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
    if (canDrive) return;
    setHold(false);
    setGasOn(false);
  }, [canDrive]);

  // once the first car is home: the seconds left, ticking for those still driving
  const graceLeft = sv.endsAt !== null && sv.phase !== 'over' && view.phase !== 'over' ? Math.max(0, Math.ceil((sv.endsAt - clock.now()) / 1000)) : null;
  const ticked = useRef<number | null>(null);
  useEffect(() => {
    if (graceLeft === null || !canDrive || graceLeft > 5 || graceLeft === ticked.current) return;
    ticked.current = graceLeft;
    if (graceLeft > 0) sprintSfx.tick();
  }, [graceLeft, canDrive]);

  // someone else crossed the line: their row in the standings glows a moment (nothing over the road)
  const [flash, setFlash] = useState<string | null>(null);
  const homeWas = useRef(new Set(Object.keys(sv.places)));
  useEffect(() => {
    const fresh = Object.keys(sv.places).filter((id) => !homeWas.current.has(id));
    fresh.forEach((id) => homeWas.current.add(id));
    const id = fresh.find((x) => x !== meId && sv.cars[x]?.finish != null);
    if (!id || sv.phase === 'over' || view.phase === 'over') return;
    setFlash(id);
    tm.later(() => setFlash((n) => (n === id ? null : n)), 2400);
  }, [sv.places]);

  // the live places as last drawn (the same numbers as on the cars): home first by their step, then by distance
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
    else if (!drove) status = '👆 Tap top or bottom to change lane';
    else status = `🏎️ ${ordinal(rankOf(meId))} of ${order.length}`;
  }

  const lenKey = Object.entries(SPRINT_LENGTHS).find(([, v]) => v === sv.length)?.[0] ?? 'normal';
  const infoMine = mine ? (
    <p className="tinfo-counts">
      <span>{`🛣️ ${LEN_TEXT[lenKey]} · ${sv.traffic === 'heavy' ? 'Busy road' : 'Normal road'}`}</span>
      <span>{powers ? '⚡ Super powers' : '🚫 No powers'}</span>
      <span>{powers ? `💥 ${plural(car.hits, 'hit')} · 🥫 ${plural(car.cans, 'can')}` : `💥 ${plural(car.hits, 'hit')}`}</span>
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
      <div ref={stageRef} className="sr-stage" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onLostPointerCapture={onUp}>
        <Road frame={race.frame} look={look} onFrame={onFrame} />
        <div className="sr-path" aria-hidden>
          <i className="sr-path-line" />
          {mine && <i ref={trailRef} className="sr-path-mine" />}
          <i className="sr-path-flag">🏁</i>
          {order.map((id) => (
            <span key={id} ref={(el) => void (pins.current[id] = el)} className={cx('sr-dot', id === meId && mine && 'me')} style={{ '--c': colorOf(id) } as CSSProperties}>
              <i data-no-translate />
            </span>
          ))}
        </div>
        <Board
          ids={live}
          rankOf={rankOf}
          colorOf={colorOf}
          nameOf={name}
          me={mine ? meId : null}
          finOf={finOf}
          bubbleOf={bubbleOf}
          flash={flash}
          onTap={canDrive ? undefined : (id) => view.players.some((p) => p.id === id) && base.setTarget(id)}
        />
        {mine && myFin === null && (
          <div ref={hudRef} className="sr-hud">
            {powers && <span ref={powRef} className="sr-pw" />}
            <b ref={speedRef} className="sr-kmh">
              0
            </b>
            <small>km/h</small>
          </div>
        )}
        {canDrive && graceLeft !== null && (
          <b key={graceLeft} className={cx('sr-grace', graceLeft <= 5 && 'low')} role="timer">
            {`Race ends in ${graceLeft}`}
          </b>
        )}
        <div ref={popAt} className="sr-pop-at" aria-hidden>
          {pop && (
            <b key={pop.key} className="sr-pop">
              {pop.text}
            </b>
          )}
        </div>
        {myFin !== null && view.phase !== 'over' && (
          <div className="sr-done" role="status">
            <b>{`🏁 Finished ${ordinal(myPlace ?? 1)} · ${raceTime(myFin)}`}</b>
            {sv.phase !== 'over' && <small>Waiting for the others…</small>}
          </div>
        )}
      </div>
      {mine && (
        <aside ref={sideRef} className={cx('sr-side', powers && 'pw')}>
          {powers && (
            <button
              className={cx('sr-power', held && 'ready')}
              disabled={!canDrive || !held}
              aria-label={held ? `Use ${held}` : 'No power yet'}
              onPointerDown={(e) => {
                e.preventDefault();
                unlockAudio();
                usePower();
              }}
              onContextMenu={(e) => e.preventDefault()}
            >
              <span key={held ?? '-'} aria-hidden>
                {held ? ICON[held] : '⚡'}
              </span>
              <b>Power</b>
            </button>
          )}
          {powers && (
            <div className="sr-nitro-box">
              <button className={cx('sr-nitro', hold && 'on')} disabled={!canDrive} {...holdProps(nitro)}>
                <span aria-hidden>💨</span>
                <b>Nitro</b>
              </button>
              <span className="sr-fuel">
                <i ref={fuelRef} />
              </span>
            </div>
          )}
          <button className={cx('sr-gas', gasOn && 'on')} disabled={!canDrive} {...holdProps(gas)}>
            <span aria-hidden>⏩</span>
            <b>Gas</b>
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
        tips={powers ? TIPS_POWERS : TIPS}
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
  'Hold Gas (→ on a keyboard) to go faster',
  'Cones and potholes slow you down; oil spins you for a second',
  'The other cars are ghosts: drive straight through them',
  'The line on top is the race: each dot is a car, the gold one is you',
  'Once someone finishes, everyone else has 15 seconds',
];
const TIPS_POWERS = [
  ...TIPS.slice(0, 2),
  'Drive over a can: ⛽ fills your Nitro, 🛡️ 🦘 🚀 wait on the Power button (E on a keyboard)',
  'Hold 💨 Nitro (Space on a keyboard) for even more speed while you have fuel',
  ...TIPS.slice(2),
];
