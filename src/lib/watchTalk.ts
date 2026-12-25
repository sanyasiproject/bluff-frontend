// Watcher talk: may watchers chat and use live voice in this room (RoomView.watchTalk, the host's switch)
import type { RoomView } from '../types';
import { amSeated, matesOf, selfId, sharesSeat } from './seatShare';

/** I'm watching this room, not seated */
export function amWatching(view: RoomView): boolean {
  // a seat partner plays
  return !amSeated(view) && view.watchers.some((w) => w.id === selfId(view));
}

/** an admin who opened the room from the Admin section and is still hidden: no chat, throws, voice or seat until they show themselves */
export const adminHidden = (view: RoomView | null | undefined): boolean => !!view && view.adminWatch?.shown === false;

/** I'm watching and the host muted watchers (older servers: never) */
export function watcherMuted(view: RoomView | null | undefined): boolean {
  // a hidden admin reads the room but sends nothing, like a muted watcher
  if (adminHidden(view)) return true;
  return !!view && view.watchTalk === false && amWatching(view);
}

/** me as a live voice member: a seated person, or a watcher while the host lets watchers talk (older servers: players only) */
export function voiceSelf(view: RoomView): { id: string; name: string; registered: boolean; live?: boolean; mic?: boolean } | null {
  // a hidden admin is in nobody's voice
  if (adminHidden(view)) return null;
  const me = selfId(view);
  const seat = view.players.find((p) => p.id === me);
  if (seat) return seat.bot ? null : seat;
  // a seat partner talks like a player
  const mate = matesOf(view).find((x) => x.id === me);
  if (mate) return { id: mate.id, name: mate.name, registered: mate.username !== null, live: mate.live, mic: mate.mic };
  const w = view.watchers.find((x) => x.id === me);
  if (!w || (view.watchTalk !== true && !sharesSeat(view, me))) return null;
  return { id: w.id, name: w.name, registered: w.username !== null, live: w.live, mic: w.mic };
}

/** everyone else in live voice: players and watchers the server marks live */
export function livePeersOf(view: RoomView): string[] {
  const ids = [...view.players, ...matesOf(view)].filter((p) => p.live).map((p) => p.id);
  // watchers count only while the host lets them talk; dropped at once when muted (seat partners always count)
  for (const w of view.watchers) if (w.live && (view.watchTalk === true || sharesSeat(view, w.id))) ids.push(w.id);
  return ids.filter((id) => id !== selfId(view));
}

/** how many people are in live voice: players, and watchers while the host lets them talk */
export function liveCount(view: RoomView): number {
  return [...view.players, ...matesOf(view)].filter((p) => p.live).length + view.watchers.filter((w) => w.live && (view.watchTalk === true || sharesSeat(view, w.id))).length;
}
