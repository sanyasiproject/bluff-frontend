// Shared seats (Pair up): up to 2 people play one game seat. Tables see that seat as me (meId); chrome about me as a person uses selfId
import { gameInfo, isPlugged, pairsAllowed, type GameConfig, type PublicPlayer, type RoomView, type WatcherView } from '../types';

/** the view a table gets: meId is the seat I play for, selfId my own member id when the two differ (app-side only) */
export type SeatView = RoomView & { selfId?: string };

/** the one place tables get their view: sharing someone's seat, that seat is "me" */
export function seatView(view: RoomView): RoomView {
  if (!view.seatId || view.seatId === view.meId) return view;
  const out: SeatView = { ...view, meId: view.seatId, selfId: view.meId };
  return out;
}

/** my own member id (the person), from a table's view or the room's */
export const selfId = (view: RoomView): string => (view as SeatView).selfId ?? view.meId;

/** seat partners who aren't a seat's entry in players, with their own name, avatar and voice (RoomView.mates on newer servers) */
export const matesOf = (view: RoomView): WatcherView[] => view.mates ?? [];

/** whose mic a seat's mark shows: the first of its people (entry, then partners) with the mic on, else the entry, else a partner in voice */
export function seatVoice(view: RoomView | null | undefined, player: PublicPlayer): PublicPlayer | WatcherView {
  const mates = view ? matesOf(view) : [];
  if (!mates.length) return player;
  // in a game sides[i][0] is the seat; without sides, the seat's partners
  const ids = view?.sides?.find((s) => s[0] === player.id) ?? [player.id, ...(player.partners ?? [])];
  const people = [player, ...mates.filter((m) => m.id !== player.id && ids.includes(m.id))];
  return people.find((p) => p.live && p.mic !== false) ?? (player.live ? player : (people.find((p) => p.live) ?? player));
}

/** the seat a member plays for: their own, or the one they share; null when not seated */
export function seatOwnerOf(view: RoomView, memberId: string): string | null {
  for (const p of view.players) if (p.id === memberId || p.partners?.includes(memberId)) return p.id;
  return null;
}

/** shares someone else's seat (not its entry in players) */
export const sharesSeat = (view: RoomView, memberId: string): boolean => view.players.some((p) => !!p.partners?.includes(memberId));

/** I play in this room: my own seat or a shared one */
export function amSeated(view: RoomView | null | undefined): boolean {
  if (!view) return false;
  if (view.seatId !== undefined) return view.seatId !== null;
  return seatOwnerOf(view, selfId(view)) !== null;
}

/** a member's own entry (name, avatar, level, connected): their seat, else their entry as a seat partner or a watcher */
export function personOf(view: RoomView, memberId: string = selfId(view)): PublicPlayer | WatcherView | undefined {
  return view.players.find((p) => p.id === memberId) ?? matesOf(view).find((m) => m.id === memberId) ?? view.watchers.find((w) => w.id === memberId);
}

/** people watching, without seat partners (older builds of the server listed them there) */
export const onlyWatchers = (view: RoomView): WatcherView[] => view.watchers.filter((w) => !sharesSeat(view, w.id));

/** sharing a seat: the own names of the others still playing it with me, else null */
export function myPartners(view: RoomView): string[] | null {
  const me = selfId(view);
  const seat = view.players.find((p) => p.id === me || p.partners?.includes(me));
  if (!seat?.partners?.length) return null;
  // the seat's entry: the others are its partners, by their own names
  if (seat.id === me) {
    const names = seat.partners.map((id) => personOf(view, id)?.name ?? '').filter(Boolean);
    return names.length ? names : null;
  }
  // a partner: the side's name ("Asha & Ravi", only people still playing) without my own
  const parts = seat.name.split(' & ');
  const at = parts.indexOf(personOf(view, me)?.name ?? '');
  if (at >= 0) parts.splice(at, 1);
  return parts.length && parts.length < seat.name.split(' & ').length ? parts : null;
}

/** why the host can't turn on Pair up for this table now, or null when it can */
export function pairsBlock(config: GameConfig, opts: { teams: boolean; ranked: boolean; cup: boolean }): string | null {
  if (!pairsAllowed(gameInfo(config.game))) return 'Not in real-time games';
  if (opts.cup) return 'Not in cup matches';
  if (opts.ranked) return 'Not on ranked tables';
  if (opts.teams) return 'Turn off 2 vs 2 first';
  return null;
}

/** the lobby's sides while Pair up is on and allowed for this table (older servers: never) */
export function lobbySides(view: RoomView): string[][] | null {
  const c = view.config;
  if (c.pairs !== true || !view.sides) return null;
  const blocked = pairsBlock(c, { teams: c.teams && c.game !== 'crazy7' && gameInfo(c.game).teams, ranked: rankedTable(c), cup: !!view.cupMatch });
  return blocked ? null : view.sides;
}

/** a ranked Bluff table */
export const rankedTable = (c: GameConfig): boolean => c.ranked === true && !isPlugged(c.game) && c.game !== 'crazy7' && c.game !== 'rang';
