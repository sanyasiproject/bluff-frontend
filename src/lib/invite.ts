import { loadCachedUser } from './userCache';

// Invite links look like https://bluff-frontend.vercel.app/i/ludo/ABCD?by=Priya&u=priya_07&pin=1234 (a preview page, api/i.ts,
// that sends players on to /?room=ABCD&pin=1234); old /?room=ABCD links still work

// /i/<kind>/<CODE>: read here too, for when the offline cache serves the app at that path
const pathCode = (): string => location.pathname.match(/^\/i\/[a-z0-9]+\/([A-Za-z]{4})\/?$/)?.[1] ?? '';

/** room code from the current page's invite link, if any */
export function inviteCode(): string | null {
  const code = (new URLSearchParams(location.search).get('room') || pathCode()).toUpperCase().replace(/[^A-Z]/g, '');
  return code.length === 4 ? code : null;
}

/** removes ?room= (and an /i/ path) so a reload or "Leave room" doesn't join again */
export function clearInvite(): void {
  const path = location.pathname.startsWith('/i/') ? '/' : location.pathname;
  if (location.search || path !== location.pathname) history.replaceState(null, '', path + location.hash);
}

/** the PIN from an invite link of a locked room (?pin=1234), if any */
export function invitePin(): string | null {
  const pin = new URLSearchParams(location.search).get('pin') ?? '';
  return /^[0-9]{4}$/.test(pin) ? pin : null;
}

/** who and what an invite is for, shown in the chat preview card */
export interface InviteFrom {
  /** the room's game kind */
  game?: string | null;
  /** the inviter's name: only the first word goes in the link */
  by?: string | null;
}

/** the inviter's first name for ?by=: letters only, at most 20 */
export function firstName(name: string | null | undefined): string {
  const word = (name ?? '').replace(/<[^>]*>?/g, ' ').replace(/[^\p{L}\p{M}\p{N} .'-]/gu, ' ').trim().split(/\s+/)[0] ?? '';
  return [...word].slice(0, 20).join('').replace(/^[.'-]+|[.'-]+$/g, '');
}

// a locked room's invite (host only) carries its PIN, so friends join in one tap
export function inviteLink(code: string, pin?: string | null, from?: InviteFrom): string {
  const kind = (from?.game ?? '').toLowerCase();
  if (!/^[a-z0-9]{2,12}$/.test(kind)) return `${location.origin}/?room=${code}${pin ? `&pin=${pin}` : ''}`;
  const q = new URLSearchParams();
  const by = firstName(from?.by);
  if (by) q.set('by', by);
  // my username: a new friend who signs up through it brings us both a reward (src/bring)
  const me = loadCachedUser()?.username;
  if (me) q.set('u', me);
  if (pin) q.set('pin', pin);
  const qs = q.toString();
  return `${location.origin}/i/${kind}/${code}${qs ? `?${qs}` : ''}`;
}

export const inviteText = (code: string, pin?: string | null) => `Join my Game Baithak room 🎲 Room code: ${code}${pin ? ` · PIN: ${pin}` : ''}`;

export const inviteMessage = (code: string, pin?: string | null, from?: InviteFrom) => `${inviteText(code, pin)}\n${inviteLink(code, pin, from)}`;

export const whatsappUrl = (code: string, pin?: string | null, from?: InviteFrom) => `https://wa.me/?text=${encodeURIComponent(inviteMessage(code, pin, from))}`;
