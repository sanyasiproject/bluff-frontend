// Dev only (?sprintPreview=1, =over, &n=2..4, &mode=powers (default) | normal, &len=short|normal|long, &traffic=heavy, &lag=ms): Sadak Sprint on a fake room with a tiny local server and bots that grab cans and press Power
import { useEffect, useMemo, useRef, useState } from 'react';
import { GAME_LOOKS, SPRINT_COUNTDOWN_MS, sprintTickAt, type GameLookChoice, type PluggedMove, type SprintLength, type SprintMode, type SprintView } from '../../types';
import type { Actions } from '../../useBluff';
import { fakeAuth, FAKE_IDS, fakeView } from '../turnkit/fakeRoom';
import { drive, finishedRace, input, newRace, viewOf, type SimRace } from './sim';
import { SprintTable } from './SprintTable';

/** each bot drives a different car design, so the preview shows them (seat i takes the (i + 1)th of each slot) */
const botLook = (i: number): GameLookChoice => Object.fromEntries((GAME_LOOKS.sprint ?? []).map((s) => [s.slot, s.looks[(i + 1) % s.looks.length].id]));

/** views go out about 5 times a second, like the backend */
const PUSH_MS = 200;

export function SprintPreview() {
  const q = new URLSearchParams(location.search);
  const over = q.get('sprintPreview') === 'over';
  const n = Math.min(4, Math.max(2, Number(q.get('n') ?? 4) || 4));
  const len = (['short', 'normal', 'long'].includes(q.get('len') ?? '') ? q.get('len') : 'short') as SprintLength;
  const heavy = q.get('traffic') === 'heavy';
  // Super powers by default, so the preview shows cans and the Power button
  const mode: SprintMode = q.get('mode') === 'normal' ? 'normal' : 'powers';
  const lag = Math.max(0, Number(q.get('lag') ?? 60) || 0);
  const ids = FAKE_IDS.slice(0, n);
  const race = useRef<SimRace | null>(null);
  if (!race.current) race.current = over ? finishedRace(ids, len, heavy, mode, Date.now()) : newRace(ids, len, heavy, mode, Date.now() + SPRINT_COUNTDOWN_MS + 1200, ids.slice(1));
  const [sv, setSv] = useState<SprintView>(() => viewOf(race.current!, Date.now()));

  // the server's clock: bots step 20 times a second, views go out every 200 ms and arrive `lag` later
  useEffect(() => {
    if (over) return;
    const r = race.current!;
    const timers = new Set<number>();
    const t = window.setInterval(() => drive(r, sprintTickAt(r.startsAt, Date.now())), 50);
    const p = window.setInterval(() => {
      const v = viewOf(r, Date.now());
      const id = window.setTimeout(() => (timers.delete(id), setSv(v)), lag);
      timers.add(id);
    }, PUSH_MS);
    return () => {
      window.clearInterval(t);
      window.clearInterval(p);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const view = useMemo(() => {
    const v = fakeView('sprint', { mode, length: len, traffic: heavy ? 'heavy' : 'normal' }, n, { kind: 'sprint', sprint: sv }, sv.phase === 'over', ids.filter((id) => sv.places[id] === 1));
    return { ...v, players: v.players.map((p, i) => (p.id === 'me' ? p : { ...p, look: botLook(i) })) };
  }, [sv]);
  const actions = useMemo(
    () =>
      new Proxy({} as Actions, {
        get: (_t, key) => {
          if (key === 'gameMove' || key === 'gameMoveQuiet')
            return (m: PluggedMove) =>
              new Promise<boolean>((done) => {
                if (m.kind !== 'sprint') return done(false);
                // a little network delay each way
                window.setTimeout(() => {
                  const ok = input(race.current!, 'me', m.move, Date.now());
                  window.setTimeout(() => done(ok), lag);
                }, lag);
              });
          if (key === 'toast') return (text: string) => console.info('toast', text);
          return async () => null;
        },
      }),
    [],
  );
  return <SprintTable view={view} actions={actions} bubbles={[]} auth={fakeAuth()} notes={[]} />;
}
