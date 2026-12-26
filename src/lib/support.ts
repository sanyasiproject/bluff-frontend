// Asking the admins for a password change (logged in from Settings, logged out from Forgot password) and the support chats
// it opens: private chats between an admin and a player who aren't friends, on the same message routes and `dm` events
// since the one Support chat: a player writes to the admins once a day (`sendContact`) and reads the answers under the id 'support'
// since 2026-12-26: CONTACT_PER_DAY messages a day (`contactLeftOf`), and the password request has its own card again
import { useEffect, useState } from 'react';
import {
  CONTACT_PER_DAY,
  LOGIN_ALERT_TEXT,
  PASSWORD_REQUEST_EVERY_H,
  SUPPORT_ID,
  type ContactBody,
  type ContactResponse,
  type DirectMessage,
  type PasswordRequestResponse,
  type PublicUser,
  type SupportChat,
  type SupportChatsResponse,
} from '../types';
import { api, ApiError, errorText } from './api';
import { socket } from './socket';

/** logged in: every admin gets a message from me; throws with the server's reason (e.g. asked too soon) */
export const requestPasswordChange = (token: string | null) => api<PasswordRequestResponse>('/me/password-request', { method: 'POST', token });

/** logged out: always answers ok, whether or not the username exists */
export const requestPasswordForgot = (username: string) => api<PasswordRequestResponse>('/auth/password-request', { body: { username } });

/** a kind line for a refused ask: too soon is said gently, anything else as the server says it */
export const askErrorText = (err: unknown): string =>
  err instanceof ApiError && err.status === 429 ? 'You asked a little while ago. Please wait before asking again.' : errorText(err);

/** when another ask is allowed after one at `at` (ISO), or null if now */
export function nextAskAt(at: string | null | undefined, now = Date.now()): Date | null {
  if (!at) return null;
  const next = new Date(new Date(at).getTime() + PASSWORD_REQUEST_EVERY_H * 3_600_000);
  return next.getTime() > now ? next : null;
}

/** one message a day to the admins, whatever it is about; throws with the server's reason (e.g. written already today) */
export const sendContact = (token: string | null, body: ContactBody) => api<ContactResponse>('/me/contact', { body, token });

/** `passwordRequestAt` as the account will carry it, from the answer's `nextAt` */
export const askedAtOf = (nextAt: string): string => new Date(new Date(nextAt).getTime() - PASSWORD_REQUEST_EVERY_H * 3_600_000).toISOString();

/** messages to the admins left today; undefined from an older server (then the once-a-day rule stays) */
export const contactLeftOf = (user: PublicUser | null | undefined): number | undefined =>
  typeof user?.contactLeft === 'number' ? Math.max(0, user.contactLeft) : undefined;

/** "3 of 5 messages left today" */
export const contactLeftText = (left: number): string => `${left} of ${CONTACT_PER_DAY} messages left today`;

/** my account right after a message went: the answer's `left`, or one less when the answer doesn't say */
export function afterContact(user: PublicUser, res: Pick<ContactResponse, 'nextAt' | 'left'>): PublicUser {
  const had = contactLeftOf(user);
  const left = typeof res.left === 'number' ? res.left : had === undefined ? undefined : Math.max(0, had - 1);
  return { ...user, passwordRequestAt: askedAtOf(res.nextAt), ...(left === undefined ? {} : { contactLeft: left }) };
}

/** "You can write again at 9:15 PM", or "… tomorrow at 9:15 PM" */
export function writeAgainText(next: Date): string {
  const time = next.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return next.toDateString() === new Date().toDateString() ? `You can write again at ${time}` : `You can write again tomorrow at ${time}`;
}

/** when my next message to the admins may go (null: now); the screen follows by itself when that time comes */
export function useNextContact(at: string | null | undefined): Date | null {
  const [, tick] = useState(0);
  const next = nextAskAt(at);
  const due = next?.getTime() ?? 0;
  useEffect(() => {
    if (!due) return;
    const t = window.setTimeout(() => tick((n) => n + 1), Math.max(0, due - Date.now()) + 500);
    return () => window.clearTimeout(t);
  }, [due]);
  return next;
}

/** the one Support chat of a player (not an account: no profile, no avatar, no username) */
export const isSupportId = (id: string): boolean => id === SUPPORT_ID;

/** a line the game itself wrote into the Support thread: shown in the app's language, not as typed text */
export const isGameNotice = (m: DirectMessage): boolean => m.from === SUPPORT_ID && m.text === LOGIN_ALERT_TEXT;

/** my support chats (newest first), read again on every new message, read mark and reconnect; null while loading or logged out */
export function useSupportChats(token: string | null): SupportChat[] | null {
  const [chats, setChats] = useState<SupportChat[] | null>(null);
  useEffect(() => {
    if (!token) return setChats(null);
    let live = true;
    const load = () =>
      void api<SupportChatsResponse>('/friends/support', { token })
        .then((res) => live && setChats(res.chats))
        .catch(() => live && setChats((c) => c ?? []));
    load();
    socket.on('dm', load);
    socket.on('dm:read', load);
    socket.on('connect', load);
    return () => {
      live = false;
      socket.off('dm', load);
      socket.off('dm:read', load);
      socket.off('connect', load);
    };
  }, [token]);
  return chats;
}
