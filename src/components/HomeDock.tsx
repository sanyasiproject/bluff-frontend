import { Icon, type IconName } from '../art/icons';
import { cupsSource } from '../cups/kit';
import { useCupBadge } from '../cups/live';
import type { Auth } from '../useAuth';
import { SpinButton } from './DailyCard';
import { GetAppButton } from './InstallCard';
import { LeagueButton } from './LeaguePage';
import { MissionsButton } from './MissionsPage';
import { FriendsDockButton } from './OnlineFriends';
import { SeasonPassHomeButton } from './SeasonPassPage';
import { ShopButton } from './ShopPage';
import { TOP_PRIZE } from '../cups/prize/money';
import { compactCoins } from '../lib/coins';
import { Trophy } from '../cups/Trophy';

interface Props {
  auth: Auth;
  online: boolean;
  onHowTo: () => void;
  onFriends: () => void;
  /** guests: the account items open Log in */
  onLogin: () => void;
  /** opens the 🏆 Cups screens */
  onCups?: () => void;
  /** guests: the Cups item opens Log in, then Cups */
  onCupsLogin?: () => void;
}

/** 🏆 Cups: my cups and making one; a shining gold trophy so it stands out; the badge counts my matches ready to play */
function CupsDockButton({ onOpen }: { onOpen: () => void }) {
  const ready = useCupBadge(cupsSource());
  return (
    <button type="button" className={`dock-item dock-cups dock-cups-hero${ready > 0 ? ' is-ready' : ''}`} aria-label={ready > 0 ? `Cups, ${ready} ready to play` : 'Cups'} onClick={onOpen}>
      <span className="dock-icon" aria-hidden>
        <Trophy look="gold" size={40} shine />
      </span>
      <span className="dock-label">Cups</span>
      {ready > 0 ? <b className="dock-badge cups-ready">{ready}</b> : <b className="dock-badge cups-new">{`🪙 ${compactCoins(TOP_PRIZE)}`}</b>}
    </button>
  );
}

/** guests: the same gold Cups tile, locked; it opens Log in */
function CupsGuestItem({ onLogin }: { onLogin: () => void }) {
  return (
    <button type="button" className="dock-item guest dock-g-cups dock-cups-hero" aria-label="Cups: log in first" onClick={onLogin}>
      <span className="dock-icon" aria-hidden>
        <Trophy look="gold" size={40} shine />
      </span>
      <span className="dock-label">Cups</span>
      <b className="dock-badge lock" aria-hidden>
        🔒
      </b>
    </button>
  );
}

/** a dock item for guests: looks the same, opens Log in */
function GuestItem({ icon, label, onLogin }: { icon: IconName; label: string; onLogin: () => void }) {
  return (
    <button type="button" className={`dock-item guest dock-g-${icon}`} aria-label={`${label}: log in first`} onClick={onLogin}>
      <span className="dock-icon" aria-hidden>
        <Icon name={icon} size={26} />
      </span>
      <span className="dock-label">{label}</span>
      <b className="dock-badge lock" aria-hidden>
        🔒
      </b>
    </button>
  );
}

/** Home: one row of round buttons for everything that isn't Play */
export function HomeDock({ auth, online, onHowTo, onFriends, onLogin, onCups, onCupsLogin }: Props) {
  const user = auth.user;
  const guestItems = !user && auth.accountsOn === true && !auth.checking;
  return (
    <nav className="home-dock" aria-label="More">
      {user ? (
        <>
          <MissionsButton auth={auth} online={online} />
          <SeasonPassHomeButton auth={auth} online={online} />
          <LeagueButton auth={auth} online={online} />
          {onCups && <CupsDockButton onOpen={onCups} />}
          <ShopButton auth={auth} online={online} />
          <SpinButton auth={auth} />
          <FriendsDockButton auth={auth} onOpen={onFriends} />
        </>
      ) : (
        guestItems && (
          <>
            <GuestItem icon="missions" label="Missions" onLogin={onLogin} />
            <GuestItem icon="league" label="Friends league" onLogin={onLogin} />
            <CupsGuestItem onLogin={onCupsLogin ?? onLogin} />
            <GuestItem icon="shop" label="Coin shop" onLogin={onLogin} />
            <GuestItem icon="friends" label="Friends" onLogin={onLogin} />
          </>
        )
      )}
      <button type="button" className="dock-item dock-howto" onClick={onHowTo}>
        <span className="dock-icon" aria-hidden>
          <Icon name="howto" size={26} />
        </span>
        <span className="dock-label">How to play</span>
      </button>
      <GetAppButton />
    </nav>
  );
}
