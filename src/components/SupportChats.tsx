// Support chats where friends' chats are opened: a player sees their admins ("🛟 Admin"), an admin every support chat ("🛟 Support")
// with a 🔑 Password tag on open requests, unread badges and a link to that user's admin page (where the reset code is made)
import '../styles/support.css';
import { lazy, Suspense, useState } from 'react';
import { useDmUnread } from '../lib/dm';
import { useSupportChats } from '../lib/support';
import type { SupportChat } from '../types';
import type { Auth } from '../useAuth';
import { Avatar } from './Avatar';

// admins only: the user page comes with the admin screens' download
const AdminUserPage = lazy(() => import('./AdminUserPage').then((m) => ({ default: m.AdminUserPage })));

/** the chats I may see: a player only those with admins */
export const visibleSupport = (chats: SupportChat[] | null, admin: boolean): SupportChat[] => (chats ?? []).filter((c) => admin || c.admin);

/** the list above "Your friends"; nothing when there are no support chats. `fake` feeds the dev preview */
export function SupportList({ auth, onOpen, fake }: { auth: Auth; onOpen: (c: SupportChat) => void; fake?: SupportChat[] }) {
  const admin = auth.user?.role === 'admin';
  const live = useSupportChats(fake ? null : auth.token);
  const unread = useDmUnread(fake ? null : auth.token);
  const [userPage, setUserPage] = useState<string | null>(null);
  const chats = visibleSupport(fake ?? live, admin);
  if (!chats.length) return null;
  return (
    <section className="sup-list">
      <p className="label">{admin ? '🛟 Support' : '🛟 Admin'}</p>
      <ul className="friend-list">
        {chats.map((c) => {
          const n = unread.bySupport?.[c.id] ?? c.unread;
          return (
            <li key={c.id} className="friend-row sup-row">
              <button type="button" className="row-open" aria-label={`Message ${c.displayName}`} onClick={() => onOpen(c)}>
                <Avatar name={c.displayName} avatar={c.avatar} size="sm" />
                {/* the name on its own line; under it the tags and the newest line */}
                <span className="sup-text">
                  <b className="sup-name" data-no-translate>
                    {c.displayName}
                  </b>
                  <span className="sup-meta">
                    {c.admin && <span className="sup-tag">🛟 Admin</span>}
                    {admin && c.passwordRequestAt && <span className="sup-tag pw">🔑 Password</span>}
                    <span className="muted small sup-last" data-no-translate>
                      {c.last ? c.last.text : `@${c.username}`}
                    </span>
                  </span>
                </span>
              </button>
              <div className="sup-acts">
                {n > 0 && <span className="req-pill">{n}</span>}
                {admin && (
                  <button type="button" className="btn small ghost sup-icon" aria-label={`${c.displayName}'s account`} title="Account" onClick={() => setUserPage(c.id)}>
                    🛠️
                  </button>
                )}
                <button type="button" className="btn small dm-btn sup-icon" aria-label={`Message ${c.displayName}`} title="Message" onClick={() => onOpen(c)}>
                  💬
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {userPage && (
        <Suspense fallback={null}>
          <AdminUserPage auth={auth} userId={userPage} onBack={() => setUserPage(null)} />
        </Suspense>
      )}
    </section>
  );
}
