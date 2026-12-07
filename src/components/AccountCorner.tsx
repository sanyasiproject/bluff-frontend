import { useEffect, useState, type CSSProperties } from 'react';
import { Icon } from '../art/icons';
import { levelInfo } from '../lib/progress';
import { compactCoins } from '../lib/coins';
import { levelOf } from '../types';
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
  /** the green online-friends count; off where the screen has its own Friends button (lobby) */
  showOnline?: boolean;
  /** Home: a level pill with progress beside the coins */
  showLevel?: boolean;
}

/** top-right corner: coins + avatar that opens the profile page, or a Log in button for guests */
export function AccountCorner({ auth, onOpenAdmin, roomCode, onInvite, onJoin, showOnline = true, showLevel = false }: Props) {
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
  const onlineCount = friends ? friends.filter((f) => f.online).length : 0;
  return (
    <>
      {/* how many friends are online; one tap opens Friends */}
      {user && showOnline && onlineCount > 0 && (
        <button className="online-pill" aria-label={`${onlineCount} friends online`} onClick={() => setSheet('friends')}>
          <i className="live-dot on" aria-hidden />
          {onlineCount}
        </button>
      )}
      {/* unread private messages; one tap opens Friends, where each friend's 💬 shows theirs */}
      {user && unread.total > 0 && (
        <button className="online-pill dm-pill" aria-label={`${unread.total} unread messages`} onClick={() => setSheet('friends')}>
          💬 {unread.total}
        </button>
      )}
      {user ? (
        <button className="account-btn" aria-label="My profile" onClick={() => setSheet('profile')}>
          {showLevel && <LevelPill user={user} />}
          <span className="coin-mini">
            <Icon name="coins" size={18} /> {compactCoins(user.coins)}
          </span>
          <Avatar name={user.displayName} avatar={user.avatar} size="sm">
            <span className="seat-lv">{levelOf(user.stats)}</span>
          </Avatar>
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

/** level number with a thin progress bar to the next level */
function LevelPill({ user }: { user: NonNullable<Auth['user']> }) {
  const info = levelInfo(user.stats);
  return (
    <span className="nt-lv-pill" aria-label={`Level ${info.level}`}>
      <Icon name="xp" size={18} />
      <b>Lv {info.level}</b>
      <i className="nt-bar" style={{ '--nt-pct': Math.round(info.progress * 100) } as CSSProperties} />
    </span>
  );
}
