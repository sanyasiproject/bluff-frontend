// Admin → 📨 Queries: the one inbox every admin shares (a thread per player: password requests, reports, any message).
// The list and its waiting count are read when the admin panel opens and again on the socket event ADMIN_QUERIES_EVENT
import { useCallback, useEffect, useRef, useState } from 'react';
import { ADMIN_QUERIES_EVENT, type AdminQueriesResponse, type AdminQuery, type AdminQueryMessage, type ContactKind } from '../types';
import { api, ApiError, errorText } from './api';
import { socket } from './socket';

/** the tag on a row: what the player's last message was about (a plain reply reads as a message) */
export const QUERY_TAG: Record<ContactKind, string> = { password: '🔑 Password', report: '🚩 Report', other: '💬 Message' };
export const queryTag = (kind: ContactKind | null): string => QUERY_TAG[kind ?? 'other'];

/** adds threads by player, newest first */
export const mergeQueries = (list: AdminQuery[], more: AdminQuery[]): AdminQuery[] => {
  const byId = new Map(list.map((q) => [q.user.id, q]));
  for (const q of more) byId.set(q.user.id, q);
  return [...byId.values()].sort((a, b) => b.last.at.localeCompare(a.last.at));
};

/** adds messages by id, oldest first */
export const mergeQueryMessages = (list: AdminQueryMessage[], more: AdminQueryMessage[]): AdminQueryMessage[] => {
  const byId = new Map(list.map((m) => [m.id, m]));
  for (const m of more) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.at.localeCompare(b.at));
};

export interface AdminQueries {
  /** null while the first read is on its way */
  queries: AdminQuery[] | null;
  /** threads waiting for an answer, over all pages */
  waiting: number;
  more: boolean;
  /** the server has no Queries yet (404) */
  old: boolean;
  error: string;
  loadingMore: boolean;
  loadMore: () => void;
  /** an admin's answer went from this app: the row stops waiting at once, then the list is read again */
  answered: (userId: string, message: AdminQueryMessage) => void;
}

/** the inbox for the admin panel: one read at the start, again on every ADMIN_QUERIES_EVENT and reconnect */
export function useAdminQueries(token: string | null): AdminQueries {
  const [queries, setQueries] = useState<AdminQuery[] | null>(null);
  const [waiting, setWaiting] = useState(0);
  const [more, setMore] = useState(false);
  const [old, setOld] = useState(false);
  const [error, setError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  /** Load more was used: a fresh first page is merged in, and its `more` no longer speaks for the list */
  const paged = useRef(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await api<AdminQueriesResponse>('/admin/queries', { token });
      setQueries((prev) => (paged.current && prev ? mergeQueries(prev, res.queries) : res.queries));
      setWaiting(res.waiting);
      if (!paged.current) setMore(res.more);
      setError('');
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setOld(true);
      else setError(errorText(err));
    }
  }, [token]);

  useEffect(() => {
    void load();
    const again = () => void load();
    socket.on(ADMIN_QUERIES_EVENT, again);
    socket.on('connect', again);
    return () => {
      socket.off(ADMIN_QUERIES_EVENT, again);
      socket.off('connect', again);
    };
  }, [load]);

  const last = queries?.[queries.length - 1]?.last.at;
  const loadMore = useCallback(() => {
    if (!last || !token) return;
    setLoadingMore(true);
    api<AdminQueriesResponse>(`/admin/queries?before=${encodeURIComponent(last)}`, { token })
      .then((res) => {
        paged.current = true;
        setQueries((prev) => mergeQueries(prev ?? [], res.queries));
        setWaiting(res.waiting);
        setMore(res.more);
        setError('');
      })
      .catch((err) => setError(errorText(err)))
      .finally(() => setLoadingMore(false));
  }, [last, token]);

  const answered = useCallback(
    (userId: string, message: AdminQueryMessage) => {
      setQueries((prev) => prev && mergeQueries(prev, prev.filter((q) => q.user.id === userId).map((q) => ({ ...q, last: message, waiting: false }))));
      void load();
    },
    [load],
  );

  return { queries, waiting, more, old, error, loadingMore, loadMore, answered };
}
