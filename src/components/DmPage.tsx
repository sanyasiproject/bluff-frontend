import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { api, ApiError, errorText } from '../lib/api';
import { cx } from '../lib/cards';
import { refreshUnread, useDmUnread } from '../lib/dm';
import { refreshOnlineFriends, useOnlineFriends } from '../lib/onlineFriends';
import { chatOn, useSettings } from '../lib/settings';
import { socket } from '../lib/socket';
import { contactLeftOf, contactLeftText, isSupportId, useSupportChats } from '../lib/support';
import { CONTACT_LIMIT_TEXT, DM_MAX_LENGTH, SUPPORT_NAME, type DirectMessage, type DmClearedEvent, type DmDeletedEvent, type DmHistoryResponse, type DmReadEvent, type SupportChat } from '../types';
import type { Auth } from '../useAuth';
import { Avatar } from './Avatar';
import { ConfirmBox } from './ConfirmBox';
import { ContactBar, ContactPop } from './ContactCard';
import { FullPage } from './FullPage';
import { MessageText, SupportFace, visibleSupport } from './SupportChats';
import '../styles/dm.css';

interface Props {
  auth: Auth;
  friend: { id: string; displayName: string };
  /** a support chat (an admin and a player who aren't friends) */
  support?: SupportChat;
  onClose: () => void;
}

/** who the open chat is with */
type Chat = { id: string; displayName: string; support?: SupportChat };

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const dayOf = (iso: string) => new Date(iso).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });

/** adds messages by id, oldest first */
const merge = (list: DirectMessage[], more: DirectMessage[]) => {
  const byId = new Map(list.map((m) => [m.id, m]));
  for (const m of more) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.at.localeCompare(b.at));
};

/** true while the screen is wider than tall */
function useLandscape(): boolean {
  const [on, setOn] = useState(() => window.matchMedia?.('(orientation: landscape)').matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.('(orientation: landscape)');
    if (!mq) return;
    const sync = () => setOn(mq.matches);
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return on;
}

/** a private 1:1 chat with a friend (or a support chat); sideways, my support chats and the other friends sit in a column beside it */
export function DmPage({ auth, friend, support, onClose }: Props) {
  const me = auth.user?.id ?? '';
  const admin = auth.user?.role === 'admin';
  const [active, setActive] = useState<Chat>({ ...friend, support });
  const wide = useLandscape();
  // the shared friends list, read only while the column is on screen
  const friends = useOnlineFriends(wide ? auth.token : null);
  const unread = useDmUnread(auth.token);
  const list = friends ? [...friends].sort((a, b) => Number(b.online) - Number(a.online)) : [];
  // support chats: in the column, and kept fresh for the one open (it reopens when an admin writes)
  const supports = visibleSupport(useSupportChats(wide || active.support ? auth.token : null), admin);
  const sup = active.support ? (supports.find((c) => c.id === active.id) ?? active.support) : undefined;
  // a player can write back only while the chat is open; admins always can
  const closed = !!sup && sup.admin && !sup.open && !admin;
  // the one Support chat has no reply box: a player writes through Contact admin, an admin's own holds only the game's notices
  // since 2026-12-26 a player's has the reply box again (see DmThread), while messages are left today
  // (an admin's own Support chat works like a player's now)
  const mode = isSupportId(active.id) ? 'contact' : undefined;

  // an ended friendship takes its chat along: off the column, and closed if it's this one
  useEffect(() => {
    const onCleared = (e: DmClearedEvent) => {
      const other = e.by === me ? e.other : e.other === me ? e.by : null;
      if (!other) return;
      if (wide) void refreshOnlineFriends();
      if (other === active.id) onClose();
    };
    socket.on('dm:cleared', onCleared);
    return () => {
      socket.off('dm:cleared', onCleared);
    };
  }, [me, active.id, wide, onClose]);

  return (
    <FullPage title={`${active.support ? '🛟' : '💬'} ${active.displayName}`} onBack={onClose}>
      <div className="lp2-dm">
        {wide && (list.length > 0 || supports.length > 0) && (
          <aside className="lp2-dm-friends" aria-label="Friends">
            <p className="lp2-dm-head">Chats</p>
            <ul>
              {supports.map((c) => (
                <li key={`s${c.id}`}>
                  <button type="button" className={cx('lp2-dm-friend', c.id === active.id && 'on')} aria-current={c.id === active.id} onClick={() => setActive({ id: c.id, displayName: c.displayName, support: c })}>
                    {isSupportId(c.id) ? <SupportFace /> : <Avatar name={c.displayName} avatar={c.avatar} size="sm" />}
                    {isSupportId(c.id) ? <b>{SUPPORT_NAME}</b> : <b data-no-translate>{`🛟 ${c.displayName}`}</b>}
                    {c.id !== active.id && (unread.bySupport?.[c.id] ?? c.unread) > 0 && <span className="req-dot">{unread.bySupport?.[c.id] ?? c.unread}</span>}
                  </button>
                </li>
              ))}
              {list.map((f) => (
                <li key={f.id}>
                  <button
                    type="button"
                    className={cx('lp2-dm-friend', f.id === active.id && 'on')}
                    aria-current={f.id === active.id}
                    onClick={() => setActive(f)}
                  >
                    <Avatar name={f.displayName} avatar={f.avatar} size="sm">
                      <i className={cx('presence', f.online && 'on')} />
                    </Avatar>
                    <b data-no-translate>{f.displayName}</b>
                    {f.id !== active.id && (unread.byFriend[f.id] ?? 0) > 0 && <span className="req-dot">{unread.byFriend[f.id]}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        )}
        {/* a new thread for each friend, so nothing carries over */}
        <DmThread key={active.id} auth={auth} friend={active} closed={closed && !mode} mode={mode} />
      </div>
    </FullPage>
  );
}

/** one thread: bubbles, live updates, load older; `closed`: a support chat the player can only read */
/** `mode`: the one Support chat, with the Contact admin button (a player) or a quiet line (an admin) in place of the reply box */
/** since 2026-12-26 a player's Support chat has the reply box and "N of 5 messages left today" under it; at 0 the limit line */
function DmThread({ auth, friend, closed = false, mode }: Omit<Props, 'onClose' | 'support'> & { closed?: boolean; mode?: 'contact' | 'notices' }) {
  const me = auth.user?.id ?? '';
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  // an admin switched private messages off: reading and deleting still work
  const dmOff = !chatOn(useSettings(), 'dm');
  /** my message whose delete button shows */
  const [picked, setPicked] = useState<string | null>(null);
  /** my message waiting for the delete confirm */
  const [deleting, setDeleting] = useState<DirectMessage | null>(null);
  /** the Contact admin form is open over the Support chat */
  const [contactOpen, setContactOpen] = useState(false);
  // since 2026-12-26 a player's Support chat has its reply box back while messages are left today (an older server keeps the button)
  const contactLeft = mode === 'contact' ? contactLeftOf(auth.user) : undefined;
  const reply = contactLeft !== undefined;
  const refreshMe = auth.refresh;
  // written from another phone today: the account read brings the count
  useEffect(() => {
    if (mode === 'contact') void refreshMe();
  }, [mode, refreshMe]);
  const toggle = (id: string) => setPicked((p) => (p === id ? null : id));
  const delRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  /** keeps the view still while older messages load above it */
  const keepFrom = useRef<number | null>(null);
  const stick = useRef(true);

  const scroller = () => endRef.current?.closest('.page') as HTMLElement | null;
  const markRead = useCallback(() => {
    void api(`/friends/${friend.id}/messages/read`, { method: 'POST', token: auth.token })
      .then(() => refreshUnread())
      .catch(() => undefined);
  }, [friend.id, auth.token]);

  // newest page, then mark the thread read
  useEffect(() => {
    let live = true;
    api<DmHistoryResponse>(`/friends/${friend.id}/messages`, { token: auth.token })
      .then((res) => {
        if (!live) return;
        setMessages((prev) => merge(prev, res.messages));
        setMore(res.more);
        markRead();
      })
      .catch((err) => live && setError(errorText(err)))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [friend.id, auth.token, markRead]);

  // live: new messages in this thread, and when they read mine
  useEffect(() => {
    const onDm = (m: DirectMessage) => {
      const mine = m.from === me && m.to === friend.id;
      if (!mine && !(m.from === friend.id && m.to === me)) return;
      const el = scroller();
      stick.current = mine || !el || el.scrollHeight - el.scrollTop - el.clientHeight < 120;
      setMessages((prev) => merge(prev, [m]));
      if (!mine && document.visibilityState === 'visible') markRead();
    };
    const onRead = (e: DmReadEvent) => {
      if (e.reader === friend.id && e.other === me) setMessages((prev) => prev.map((m) => (m.from === me ? { ...m, read: true } : m)));
    };
    const onDeleted = (e: DmDeletedEvent) => {
      if (!((e.from === me && e.to === friend.id) || (e.from === friend.id && e.to === me))) return;
      // a delete never scrolls: the view stays where it is
      stick.current = false;
      setMessages((prev) => prev.filter((m) => m.id !== e.id));
      // deleted from my other phone while its confirm is open here
      setDeleting((d) => (d?.id === e.id ? null : d));
    };
    // back online: fetch what came while the socket was down
    const onConnect = () => {
      api<DmHistoryResponse>(`/friends/${friend.id}/messages`, { token: auth.token })
        .then((res) => {
          const el = scroller();
          stick.current = !el || el.scrollHeight - el.scrollTop - el.clientHeight < 120;
          setMessages((prev) => merge(prev, res.messages));
          if (document.visibilityState === 'visible') markRead();
        })
        .catch(() => undefined);
    };
    socket.on('dm', onDm);
    socket.on('dm:read', onRead);
    socket.on('dm:deleted', onDeleted);
    socket.on('connect', onConnect);
    return () => {
      socket.off('dm', onDm);
      socket.off('dm:read', onRead);
      socket.off('dm:deleted', onDeleted);
      socket.off('connect', onConnect);
    };
  }, [friend.id, me, markRead, auth.token]);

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

  // the delete button shows above the box to type in, not under it
  useLayoutEffect(() => {
    if (picked) delRef.current?.scrollIntoView({ block: 'nearest' });
  }, [picked]);

  const loadOlder = async () => {
    const first = messages[0];
    if (!first) return;
    try {
      const res = await api<DmHistoryResponse>(`/friends/${friend.id}/messages?before=${encodeURIComponent(first.at)}`, { token: auth.token });
      keepFrom.current = scroller()?.scrollHeight ?? null;
      stick.current = false;
      setMessages((prev) => merge(prev, res.messages));
      setMore(res.more);
    } catch (err) {
      setError(errorText(err));
    }
  };

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await api<{ message: DirectMessage }>(`/friends/${friend.id}/messages`, { body: { text: body }, token: auth.token });
      stick.current = true;
      setMessages((prev) => merge(prev, [res.message]));
      setText('');
      // one of the day's messages to the admins is used: shown at once, then the account read brings the server's count
      if (reply && auth.user) {
        auth.takeUser({ ...auth.user, contactLeft: Math.max(0, contactLeft - 1) });
        void refreshMe();
      }
    } catch (err) {
      setError(errorText(err));
      if (reply && err instanceof ApiError && err.status === 429) void refreshMe();
    } finally {
      setSending(false);
    }
  };

  /** deletes my message for both of us; it leaves the list only once the server says yes */
  const unsend = async (m: DirectMessage) => {
    setDeleting(null);
    setPicked(null);
    setError('');
    try {
      await api(`/friends/${friend.id}/messages/${m.id}/delete`, { method: 'POST', token: auth.token });
      // a delete never scrolls: the view stays where it is
      stick.current = false;
      setMessages((prev) => prev.filter((x) => x.id !== m.id));
    } catch (err) {
      setError(errorText(err));
    }
  };

  const lastMine = [...messages].reverse().find((m) => m.from === me);
  const left = DM_MAX_LENGTH - [...text.trim()].length;

  return (
    <div className="lp2-dm-main">
      <div className="dm-thread">
        {more && (
          <button className="link-btn dm-older" onClick={() => void loadOlder()}>
            Load older messages
          </button>
        )}
        {loading && <p className="muted small dm-empty">Loading…</p>}
        {!loading && messages.length === 0 && !error && <p className="muted small dm-empty">No messages yet. Say hi 👋</p>}
        {messages.map((m, i) => {
          const newDay = i === 0 || dayOf(messages[i - 1].at) !== dayOf(m.at);
          const mine = m.from === me;
          return (
            <div key={m.id} className="dm-item">
              {newDay && <p className="dm-day">{dayOf(m.at)}</p>}
              <div
                className={cx('dm-bubble', mine ? 'mine' : 'theirs', picked === m.id && 'picked')}
                role={mine ? 'button' : undefined}
                tabIndex={mine ? 0 : undefined}
                aria-expanded={mine ? picked === m.id : undefined}
                onClick={mine ? () => toggle(m.id) : undefined}
                onKeyDown={
                  mine
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggle(m.id);
                        }
                      }
                    : undefined
                }
              >
                <MessageText m={m} className="dm-text" />
                <span className="dm-time">{timeOf(m.at)}</span>
              </div>
              {mine && picked === m.id && (
                <button ref={delRef} type="button" className="dm-del" onClick={() => setDeleting(m)}>
                  🗑️ Delete for everyone
                </button>
              )}
              {mine && m === lastMine && m.read && <p className="dm-seen">Seen</p>}
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      {mode && !reply ? (
        <div className="dm-compose sup-compose">
          {error && <p className="form-error">{error}</p>}
          {mode === 'contact' ? <ContactBar auth={auth} onOpen={() => setContactOpen(true)} /> : <p className="muted small dm-off">Notices from the game. You can't reply here</p>}
        </div>
      ) : reply && contactLeft <= 0 ? (
        <div className="dm-compose sup-compose sup-limit">
          {error && <p className="form-error">{error}</p>}
          <p className="muted small dm-off">{CONTACT_LIMIT_TEXT}</p>
        </div>
      ) : (
        <form
          className="dm-compose"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          {error && <p className="form-error">{error}</p>}
          {dmOff && !reply && <p className="muted small dm-off">Private messages are turned off for now</p>}
          {closed && <p className="muted small dm-off">This chat closed. Request again from Settings if you still need help</p>}
          <div className="dm-compose-row">
            <textarea
              className="input dm-input"
              rows={1}
              disabled={(dmOff && !reply) || closed}
              placeholder="Message"
              aria-label={`Message ${friend.displayName}`}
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
            <button className="btn primary" type="submit" disabled={sending || !text.trim() || left < 0 || (dmOff && !reply) || closed}>
              Send
            </button>
          </div>
          {left < 40 && <p className={cx('muted small dm-left', left < 0 && 'over')}>{left} left</p>}
          {reply && <p className="muted small sup-left">{contactLeftText(contactLeft)}</p>}
        </form>
      )}
      {contactOpen && (
        <ContactPop
          auth={auth}
          onClose={() => setContactOpen(false)}
          onSent={(m) => {
            if (!m) return;
            stick.current = true;
            setMessages((prev) => merge(prev, [m]));
          }}
        />
      )}
      {deleting && (
        <ConfirmBox
          title="Delete this message for everyone?"
          body="It will be gone for both of you."
          action="Delete"
          onCancel={() => setDeleting(null)}
          onConfirm={() => void unsend(deleting)}
        />
      )}
    </div>
  );
}
