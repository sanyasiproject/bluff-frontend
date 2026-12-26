// Admin 📨 Queries: what players wrote to the admins (password requests, reports, any message), one row per player, the same
// for every admin. A row opens the thread (AdminQueryThread), where any admin answers; the player sees the answer from Support
import { useState } from 'react';
import { cx } from '../lib/cards';
import { timeAgo } from '../lib/dates';
import { queryTag, type AdminQueries as Inbox } from '../lib/adminQueries';
import type { AdminQuery, AdminQueryMessage } from '../types';
import type { Auth } from '../useAuth';
import { AdminQueryThread } from './AdminQueryThread';
import { Avatar } from './Avatar';
import '../styles/land-admin-queries.css';

/** typed text is cut for the row; the style sheet ends it with "…" on one line */
const short = (text: string) => (text.length > 160 ? `${text.slice(0, 160)}…` : text);

/** how many players wait for an answer, as the line above the list */
const waitingText = (n: number) => (n === 0 ? 'No one is waiting' : n === 1 ? '1 player is waiting' : `${n} players are waiting`);

/** the newest line of a thread: the player's as typed, an admin's with the name in front, the game's notice in the app's language */
function LastLine({ m }: { m: AdminQueryMessage }) {
  if (m.from === 'game') return <span className="small aq-last">{m.text}</span>;
  return (
    <span className="small aq-last" data-no-translate>
      {m.from === 'admin' ? `↩ ${m.adminName ?? 'Admin'}: ${short(m.text)}` : short(m.text)}
    </span>
  );
}

function Row({ q, onOpen }: { q: AdminQuery; onOpen: () => void }) {
  return (
    <li>
      <button type="button" className={cx('panel admin-user-row aq-row', q.waiting && 'waiting')} onClick={onOpen}>
        <Avatar name={q.user.displayName} avatar={q.user.avatar} size="sm" />
        <span className="grow aq-text">
          <span className="aq-top">
            <b className="aq-name" data-no-translate>
              {q.user.displayName}
            </b>
            <span className="muted small aq-handle" data-no-translate>
              @{q.user.username}
            </span>
            <span className={cx('aq-tag', q.kind === 'password' && 'pw', q.kind === 'report' && 'report')}>{queryTag(q.kind)}</span>
          </span>
          <LastLine m={q.last} />
        </span>
        <span className="aq-side">
          {q.waiting && <span className="aq-wait">Waiting</span>}
          <span className="muted small aq-when">{timeAgo(q.last.at)}</span>
        </span>
        <span className="chevron" aria-hidden>
          ›
        </span>
      </button>
    </li>
  );
}

/** the tab: the list, and the open thread as a page over it. `inbox` is read once for the whole admin panel (its tab badge too) */
export function AdminQueries({ auth, inbox }: { auth: Auth; inbox: Inbox }) {
  /** the player whose thread is open */
  const [open, setOpen] = useState<{ id: string; name: string } | null>(null);

  if (inbox.old) return <p className="muted center-text aq-empty">Needs a newer server</p>;
  const list = inbox.queries;
  return (
    <section className="ao aq">
      <div className="ao-toolbar">
        <b className={cx('aq-count', inbox.waiting > 0 && 'some')}>{waitingText(inbox.waiting)}</b>
      </div>
      {inbox.error && <p className="form-error">{inbox.error}</p>}
      {list === null && !inbox.error && <p className="muted center-text aq-empty">Loading…</p>}
      {list !== null && list.length === 0 && <p className="muted center-text aq-empty">No messages from players yet</p>}
      {list !== null && list.length > 0 && (
        <ul className="admin-list aq-list">
          {list.map((q) => (
            <Row key={q.user.id} q={q} onOpen={() => setOpen({ id: q.user.id, name: q.user.displayName })} />
          ))}
        </ul>
      )}
      {inbox.more && (
        <button type="button" className="btn small ghost aq-more" disabled={inbox.loadingMore} onClick={inbox.loadMore}>
          {inbox.loadingMore ? 'Loading…' : 'Load more'}
        </button>
      )}
      {open && <AdminQueryThread auth={auth} userId={open.id} name={open.name} onBack={() => setOpen(null)} onAnswered={inbox.answered} />}
    </section>
  );
}
