// Support chats where friends' chats are opened: a player sees their admins ("🛟 Admin"), an admin every support chat ("🛟 Support")
// with a 🔑 Password tag on open requests, unread badges and a link to that user's admin page (where the reset code is made)
// since the one Support chat: a player sees a single "🛟 Support" row (id 'support', never an admin's name); an admin's own holds the game's notices
import '../styles/support.css';
import { lazy, Suspense, useState } from 'react';
import { useDmUnread } from '../lib/dm';
import { isGameNotice, isSupportId, useSupportChats } from '../lib/support';
import { SUPPORT_NAME, type DirectMessage, type SupportChat } from '../types';
import type { Auth } from '../useAuth';
import { Avatar } from './Avatar';

// admins only: the user page comes with the admin screens' download
const AdminUserPage = lazy(() => import('./AdminUserPage').then((m) => ({ default: m.AdminUserPage })));

/** the chats I may see: a player only those with admins */
export const visibleSupport = (chats: SupportChat[] | null, admin: boolean): SupportChat[] => (chats ?? []).filter((c) => admin || c.admin);

/** the face of the one Support chat: it is not an account, so no avatar and no first letter */
export const SupportFace = () => (
  <span className="avatar sm sup-face" aria-hidden>
    🛟
  </span>
);

/** a message's text: typed text stays as written, a line from the game itself follows the app's language */
export const MessageText = ({ m, className }: { m: DirectMessage; className?: string }) =>
  isGameNotice(m) ? (
    <span key="game" className={className}>
      {m.text}
    </span>
  ) : (
    <span key="typed" className={className} data-no-translate>
      {m.text}
    </span>
  );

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
      <p className="label">{admin || chats.some((c) => isSupportId(c.id)) ? '🛟 Support' : '🛟 Admin'}</p>
      <ul className="friend-list">
        {chats.map((c) => {
          const n = unread.bySupport?.[c.id] ?? c.unread;
          // the one Support chat is not an account: a buoy for a face, no username, no account page
          const game = isSupportId(c.id);
          const open = game ? '🛟 Support' : `Message ${c.displayName}`;
          return (
            <li key={c.id} className="friend-row sup-row">
              <button type="button" className="row-open" aria-label={open} onClick={() => onOpen(c)}>
                {game ? <SupportFace /> : <Avatar name={c.displayName} avatar={c.avatar} size="sm" />}
                {/* the name on its own line; under it the tags and the newest line */}
                <span className="sup-text">
                  {game ? (
                    <b className="sup-name">{SUPPORT_NAME}</b>
                  ) : (
                    <b className="sup-name" data-no-translate>
                      {c.displayName}
                    </b>
                  )}
                  <span className="sup-meta">
                    {c.admin && !game && <span className="sup-tag">🛟 Admin</span>}
                    {admin && c.passwordRequestAt && <span className="sup-tag pw">🔑 Password</span>}
                    {c.last ? (
                      <MessageText m={c.last} className="muted small sup-last" />
                    ) : (
                      !game && (
                        <span className="muted small sup-last" data-no-translate>
                          {`@${c.username}`}
                        </span>
                      )
                    )}
                  </span>
                </span>
              </button>
              <div className="sup-acts">
                {n > 0 && <span className="req-pill">{n}</span>}
                {admin && !game && (
                  <button type="button" className="btn small ghost sup-icon" aria-label={`${c.displayName}'s account`} title="Account" onClick={() => setUserPage(c.id)}>
                    🛠️
                  </button>
                )}
                <button type="button" className="btn small dm-btn sup-icon" aria-label={open} title="Message" onClick={() => onOpen(c)}>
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
