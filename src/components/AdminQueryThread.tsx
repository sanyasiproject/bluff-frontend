// Admin 📨 Queries, one player's thread: who they are on top (Open player goes to the admin user page, where the reset code is
// made), their messages on the left, every admin's answers on the right with that admin's name, the game's notices in the middle
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { mergeQueryMessages } from '../lib/adminQueries';
import { api, errorText } from '../lib/api';
import { cx } from '../lib/cards';
import { formatCoins } from '../lib/coins';
import { monthYear } from '../lib/dates';
import { socket } from '../lib/socket';
import { ADMIN_QUERIES_EVENT, DM_MAX_LENGTH, type AdminQueryMessage, type AdminQueryReplyBody, type AdminQueryThreadResponse, type AdminQueryUser } from '../types';
import type { Auth } from '../useAuth';
import { AdminUserPage } from './AdminUserPage';
import { Avatar } from './Avatar';
import { FullPage } from './FullPage';
import { LevelBadge } from './LevelBadge';

interface Props {
  auth: Auth;
  userId: string;
  /** the player's name for the page title until the thread has loaded */
  name: string;
  onBack: () => void;
  /** my answer went: the list's row stops waiting */
  onAnswered: (userId: string, message: AdminQueryMessage) => void;
}

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const dayOf = (iso: string) => new Date(iso).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });

/** the player's details and the way to their admin page */
function Who({ user, onOpen }: { user: AdminQueryUser; onOpen: () => void }) {
  return (
    <>
      <div className="aq-who-top">
        <Avatar name={user.displayName} avatar={user.avatar} size="sm" />
        <div className="aq-who-name">
          <b data-no-translate>{user.displayName}</b>
          <span className="muted small" data-no-translate>
            @{user.username}
          </span>
        </div>
      </div>
      <div className="aq-facts">
        <LevelBadge level={user.level} />
        <span className="aq-fact" data-no-translate>
          🪙 {formatCoins(user.coins)}
        </span>
        <span className="aq-fact">Joined {monthYear(user.createdAt)}</span>
        {user.blocked && <span className="tag danger-tag">Blocked</span>}
        {user.resetCode && <span className="aq-tag pw">🔑 Reset code on</span>}
      </div>
      <button type="button" className="btn small aq-open" onClick={onOpen}>
        Open player
      </button>
    </>
  );
}

/** one message: the player's on the left, an admin's on the right under their name, the game's notice plain in the middle */
function Line({ m }: { m: AdminQueryMessage }) {
  if (m.from === 'game')
    return (
      <p className="aq-note">
        <span className="dm-text">{m.text}</span> <span className="dm-time">{timeOf(m.at)}</span>
      </p>
    );
  return (
    <>
      {m.from === 'admin' && (
        <p className="aq-by">
          <span data-no-translate>{m.adminName ?? 'Admin'}</span> <span>(admin)</span>
        </p>
      )}
      <div className={cx('dm-bubble', m.from === 'admin' ? 'mine' : 'theirs')}>
        <span className="dm-text" data-no-translate>
          {m.text}
        </span>
        <span className="dm-time">{timeOf(m.at)}</span>
      </div>
    </>
  );
}

export function AdminQueryThread({ auth, userId, name, onBack, onAnswered }: Props) {
  const [user, setUser] = useState<AdminQueryUser | null>(null);
  const [messages, setMessages] = useState<AdminQueryMessage[]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  /** the player's admin page is open over the thread */
  const [userPage, setUserPage] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  /** keeps the view still while older messages load above it */
  const keepFrom = useRef<number | null>(null);
  const stick = useRef(true);
  /** older pages were loaded: a fresh newest page is merged in, not put in their place */
  const older = useRef(false);
  /** the first read always ends at the newest message */
  const fresh = useRef(true);

  const scroller = () => endRef.current?.closest('.page') as HTMLElement | null;

  /** the newest page and the player's details; also on every ADMIN_QUERIES_EVENT, on reconnect and back from the admin page */
  const load = useCallback(async () => {
    try {
      const res = await api<AdminQueryThreadResponse>(`/admin/queries/${userId}`, { token: auth.token });
      const el = scroller();
      stick.current = fresh.current || !el || el.scrollHeight - el.scrollTop - el.clientHeight < 120;
      fresh.current = false;
      setUser(res.user);
      setMessages((prev) => (older.current ? mergeQueryMessages(prev, res.messages) : mergeQueryMessages([], res.messages)));
      if (!older.current) setMore(res.more);
      setError('');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [userId, auth.token]);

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

  // to the newest message, or hold still after loading older ones
  useLayoutEffect(() => {
    const el = scroller();
    if (keepFrom.current !== null && el) {
      el.scrollTop += el.scrollHeight - keepFrom.current;
      keepFrom.current = null;
    } else if (stick.current) {
      endRef.current?.scrollIntoView({ block: 'end' });
    }
  }, [messages]);

  const loadOlder = async () => {
    const first = messages[0];
    if (!first) return;
    try {
      const res = await api<AdminQueryThreadResponse>(`/admin/queries/${userId}?before=${encodeURIComponent(first.at)}`, { token: auth.token });
      older.current = true;
      keepFrom.current = scroller()?.scrollHeight ?? null;
      stick.current = false;
      setMessages((prev) => mergeQueryMessages(prev, res.messages));
      setMore(res.more);
    } catch (err) {
      setError(errorText(err));
    }
  };

  const send = async () => {
    const body: AdminQueryReplyBody = { text: text.trim() };
    if (!body.text || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await api<{ message: AdminQueryMessage }>(`/admin/queries/${userId}/reply`, { body, token: auth.token });
      stick.current = true;
      setMessages((prev) => mergeQueryMessages(prev, [res.message]));
      setText('');
      onAnswered(userId, res.message);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSending(false);
    }
  };

  const left = DM_MAX_LENGTH - [...text.trim()].length;
  const shown = user?.displayName ?? name;

  return (
    <>
    <FullPage title={`📨 ${shown}`} onBack={onBack}>
      <div className="lp2-dm aq-page">
        <aside className="panel aq-who" aria-label="Player">
          {user ? <Who user={user} onOpen={() => setUserPage(true)} /> : <p className="muted small">{loading ? 'Loading…' : shown}</p>}
        </aside>
        <div className="lp2-dm-main">
          <div className="dm-thread aq-thread">
            {more && (
              <button type="button" className="link-btn dm-older" onClick={() => void loadOlder()}>
                Load older messages
              </button>
            )}
            {loading && <p className="muted small dm-empty">Loading…</p>}
            {!loading && messages.length === 0 && !error && <p className="muted small dm-empty">No messages yet</p>}
            {messages.map((m, i) => (
              <div key={m.id} className={cx('dm-item aq-item', `aq-from-${m.from}`)}>
                {(i === 0 || dayOf(messages[i - 1].at) !== dayOf(m.at)) && <p className="dm-day">{dayOf(m.at)}</p>}
                <Line m={m} />
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <form
            className="dm-compose aq-reply"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            {error && <p className="form-error">{error}</p>}
            <div className="dm-compose-row">
              <textarea
                className="input dm-input"
                rows={1}
                placeholder="Reply as Support"
                aria-label={`Reply to ${shown}`}
                maxLength={DM_MAX_LENGTH + 20}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  // Enter sends on a computer; Shift+Enter is a new line
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void send();
                  }
                }}
              />
              <button className="btn primary" type="submit" disabled={sending || !text.trim() || left < 0}>
                {sending ? 'Sending…' : 'Reply'}
              </button>
            </div>
            {left < 40 && <p className={cx('muted small dm-left', left < 0 && 'over')}>{left} left</p>}
          </form>
        </div>
      </div>
    </FullPage>
    {/* after the thread's page, so it opens over it */}
    {userPage && (
      <AdminUserPage
        auth={auth}
        userId={userId}
        onBack={() => {
          setUserPage(false);
          void load();
        }}
      />
    )}
    </>
  );
}
