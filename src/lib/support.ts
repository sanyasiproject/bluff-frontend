// Asking the admins for a password change (logged in from Settings, logged out from Forgot password) and the support chats
// it opens: private chats between an admin and a player who aren't friends, on the same message routes and `dm` events
import { useEffect, useState } from 'react';
import { PASSWORD_REQUEST_EVERY_H, type PasswordRequestResponse, type SupportChat, type SupportChatsResponse } from '../types';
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
