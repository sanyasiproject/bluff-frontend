// Remote switches from the server (GET /api/settings + `settings:update`): games on/off and hidden, NEW, option defaults,
// the Home banner and maintenance; the last copy is kept on the phone. Offline pass-and-play never reads them.
import { useSyncExternalStore } from 'react';
import { GAME_CATALOG, SETTINGS_EVENT, type AppBanner, type GameConfig, type GameInfo, type GameKind, type PublicSettings } from '../types';
import { api } from './api';
import { loadPref, savePref } from './storage';
import { socket } from './socket';

const KEY = 'settings';
let current: PublicSettings | null = readCached();
let started = false;
const subs = new Set<() => void>();

function readCached(): PublicSettings | null {
  try {
    const raw = loadPref(KEY);
    const s = raw ? (JSON.parse(raw) as PublicSettings) : null;
    return s && typeof s === 'object' && s.games && s.maintenance ? s : null;
  } catch {
    return null;
  }
}

/** takes a copy from the server (null: a server without switches) */
function take(s: PublicSettings | null): void {
  if (!s || typeof s !== 'object' || !s.games) return;
  current = s;
  savePref(KEY, JSON.stringify(s));
  subs.forEach((fn) => fn());
}

/** loads the settings once and follows the server's pushes; called by the online app */
export function startSettings(): void {
  if (started) return;
  started = true;
  // the socket copy is always fresh; the HTTP one may come from a 60 s cache, so it never replaces a socket copy
  let live = false;
  const load = () => void api<PublicSettings | null>('/settings').then((s) => !live && take(s), () => undefined);
  load();
  socket.on(SETTINGS_EVENT, (s: PublicSettings | null) => {
    live = true;
    take(s);
  });
  // servers that don't push on connect: after a long sleep the push may have been missed
  socket.on('connect', load);
}

const subscribe = (fn: () => void) => {
  subs.add(fn);
  return () => void subs.delete(fn);
};
const snapshot = () => current;

/** the latest settings, or null before the first copy */
export const useSettings = (): PublicSettings | null => useSyncExternalStore(subscribe, snapshot, snapshot);
export const getSettings = snapshot;

/** new rooms and games of it can be made */
export const gameEnabled = (s: PublicSettings | null, kind: GameKind): boolean => s?.games[kind]?.enabled !== false;

/** shown on Home lists and pickers: on and not hidden */
export const gameListed = (s: PublicSettings | null, kind: GameKind): boolean => gameEnabled(s, kind) && !s?.games[kind]?.hidden;

/** NEW badge: the server's word, else the catalog's */
export const gameIsNew = (s: PublicSettings | null, g: GameInfo): boolean => s?.games[g.kind]?.isNew ?? !!g.isNew;

/** the catalog games shown on Home */
export const listedGames = (s: PublicSettings | null): GameInfo[] => GAME_CATALOG.filter((g) => gameListed(s, g.kind));

/** an admin's option defaults for a game */
export const gameDefaults = (s: PublicSettings | null, kind: GameKind): GameConfig['opts'] | undefined => s?.games[kind]?.defaults;

/** the banner while it is due; null when none or expired */
export function liveBanner(s: PublicSettings | null, now = Date.now()): AppBanner | null {
  const b = s?.banner;
  return b && b.text && (!b.until || b.until > now) ? b : null;
}

/** maintenance is on */
export const inMaintenance = (s: PublicSettings | null): boolean => !!s?.maintenance?.on;

/** a chat switch (room, quick or dm) is on; older servers don't send them: on */
export const chatOn = (s: PublicSettings | null, kind: keyof NonNullable<PublicSettings['chat']>): boolean => s?.chat?.[kind] !== false;
