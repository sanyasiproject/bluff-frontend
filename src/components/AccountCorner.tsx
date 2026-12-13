import { useEffect, useState } from 'react';
import { Icon } from '../art/icons';
import { compactCoins } from '../lib/coins';
import type { Auth } from '../useAuth';
import type { InviteAck } from '../useBluff';
import { useOnlineFriends } from '../lib/onlineFriends';
import { useDmUnread } from '../lib/dm';
import { AccountSheet } from './AccountSheet';
import { FriendsSheet } from './FriendsSheet';
import { ProfilePage } from './ProfilePage';
import { Avatar } from './Avatar';

type Sheet = 'login' | 'register' | 'profile' | 'friends';

interface Props {
  auth: Auth;
  /** shown on the home screen only */
  onOpenAdmin?: () => void;
  /** when in a room, friends can be invited to it */
  roomCode?: string;
  onInvite?: (userId: string) => Promise<InviteAck | null>;
  onJoin?: (userId: string, watch: boolean) => Promise<boolean>;
  /** the friends-online count in the Friends pill; off where the screen has its own Friends button (lobby: the pill then shows only unread messages) */
  showOnline?: boolean;
}

/** top-right corner: the Friends pill (friends online, unread messages), then coins + avatar that opens the profile page; a Log in button for guests */
export function AccountCorner({ auth, onOpenAdmin, roomCode, onInvite, onJoin, showOnline = true }: Props) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [loginHint, setLoginHint] = useState(false);
  useEffect(() => {
    if (!loginHint) return;
    const t = window.setTimeout(() => setLoginHint(false), 2400);
    return () => window.clearTimeout(t);
  }, [loginHint]);
  const friends = useOnlineFriends(auth.user && showOnline ? auth.token : null);
  const unread = useDmUnread(auth.user ? auth.token : null);
  const close = () => setSheet(null);
  if (!auth.accountsOn || auth.checking) return null;

  const user = auth.user;
  const onlineCount = showOnline && friends ? friends.filter((f) => f.online).length : 0;
  // unread private messages: friends' and support chats (lib/dm counts both)
  const dms = unread.total;
  const friendsLabel = [onlineCount > 0 && `${onlineCount} friends online`, dms > 0 && `${dms} unread messages`].filter(Boolean).join(', ');
  return (
    <>
      {/* one Friends pill: 👥 friends online (green dot) and a red 💬 badge for unread messages; one tap opens Friends */}
      {user && (onlineCount > 0 || dms > 0) && (
        <button type="button" className="online-pill friends-pill" aria-label={friendsLabel} onClick={() => setSheet('friends')}>
          {onlineCount > 0 && (
            <>
              <i className="live-dot on" aria-hidden />
              <span aria-hidden>{`👥 ${onlineCount}`}</span>
            </>
          )}
          {dms > 0 && (
            <b className="fp-dm" aria-hidden>
              {`💬 ${dms > 99 ? '99+' : dms}`}
            </b>
          )}
        </button>
      )}
      {user ? (
        <button className="account-btn" aria-label="My profile" onClick={() => setSheet('profile')}>
          <span className="coin-mini">
            <Icon name="coins" size={18} /> {compactCoins(user.coins)}
          </span>
          {/* no level up here (it lives in Profile and on seats): coins, avatar and the friend-request dot only */}
          <Avatar name={user.displayName} avatar={user.avatar} size="sm" />
          {auth.friendRequests > 0 && (
            <span className="req-dot" aria-label={`${auth.friendRequests} friend requests`}>
              {auth.friendRequests}
            </span>
          )}
        </button>
      ) : (
        <button
          className={`btn small primary login-pill${roomCode ? ' off' : ''}`}
          aria-disabled={roomCode ? true : undefined}
          title={roomCode ? 'Leave the room first' : undefined}
          onClick={() => (roomCode ? setLoginHint(true) : setSheet('login'))}
        >
          Log in
        </button>
      )}
      {/* logging in inside a room would keep the old guest seat */}
      {!user && roomCode && loginHint && (
        <span className="login-hint" role="status">
          Leave the room first
        </span>
      )}

      {(sheet === 'login' || sheet === 'register') && <AccountSheet initial={sheet} auth={auth} onClose={close} />}
      {sheet === 'friends' && user && <FriendsSheet auth={auth} roomCode={roomCode} onInvite={onInvite} onJoin={onJoin} onClose={close} />}
      {sheet === 'profile' && user && (
        <ProfilePage auth={auth} onClose={close} onOpenAdmin={onOpenAdmin} roomCode={roomCode} onInvite={onInvite} onJoin={onJoin} />
      )}
    </>
  );
}
