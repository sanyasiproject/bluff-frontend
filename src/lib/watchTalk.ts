// Watcher talk: may watchers chat and use live voice in this room (RoomView.watchTalk, the host's switch)
import type { RoomView } from '../types';

/** I'm watching this room, not seated */
export function amWatching(view: RoomView): boolean {
  return !view.players.some((p) => p.id === view.meId) && view.watchers.some((w) => w.id === view.meId);
}

/** I'm watching and the host muted watchers (older servers: never) */
export function watcherMuted(view: RoomView | null | undefined): boolean {
  return !!view && view.watchTalk === false && amWatching(view);
}

/** me as a live voice member: a seated person, or a watcher while the host lets watchers talk (older servers: players only) */
export function voiceSelf(view: RoomView): { id: string; name: string; registered: boolean; live?: boolean; mic?: boolean } | null {
  const seat = view.players.find((p) => p.id === view.meId);
  if (seat) return seat.bot ? null : seat;
  const w = view.watchers.find((x) => x.id === view.meId);
  if (!w || view.watchTalk !== true) return null;
  return { id: w.id, name: w.name, registered: w.username !== null, live: w.live, mic: w.mic };
}

/** everyone else in live voice: players and watchers the server marks live */
export function livePeersOf(view: RoomView): string[] {
  const ids = view.players.filter((p) => p.live).map((p) => p.id);
  // watchers count only while the host lets them talk; dropped at once when muted
  if (view.watchTalk === true) for (const w of view.watchers) if (w.live) ids.push(w.id);
  return ids.filter((id) => id !== view.meId);
}

/** how many people are in live voice: players, and watchers while the host lets them talk */
export function liveCount(view: RoomView): number {
  return view.players.filter((p) => p.live).length + (view.watchTalk === true ? view.watchers.filter((w) => w.live).length : 0);
}
