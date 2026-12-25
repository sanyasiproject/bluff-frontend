// The co-host: one person the host picks who may choose the game and its rules in the lobby (badge, sheet buttons, the co-host's own note)
import { COIN_UI } from '../coins/text';
import { formatCoins } from '../lib/coins';
import { BOT_LEVEL_NAMES, COHOST, COHOST_TEXT, isPlugged, type RoomView } from '../types';
import type { Actions } from '../useBluff';

/** this server knows co-hosts and this room may have one (never a cup's match room) */
export const coHostOn = (view: RoomView): boolean => view.configRev !== undefined && !view.cupMatch;

/** is this member the room's co-host now */
export const isCoHost = (view: RoomView, id: string): boolean => !!view.coHostId && view.coHostId === id;

/** I am the co-host (never the host) */
export const amCoHost = (view: RoomView): boolean => view.meId !== view.hostId && isCoHost(view, view.meId);

/** the 🎮 over a seat, in the host crown's place (nobody is both) */
export function CoHostCrown({ view, id }: { view: RoomView; id: string }) {
  if (!isCoHost(view, id)) return null;
  return (
    <span className="room-crown" aria-label={COHOST.name} title={COHOST.name}>
      {COHOST.icon}
    </span>
  );
}

/** "🎮 Co-host" on a row of the people lists */
export function CoHostTag({ view, id }: { view: RoomView; id: string }) {
  if (!isCoHost(view, id)) return null;
  return <span className="tag">{`${COHOST.icon} ${COHOST.name}`}</span>;
}

interface ButtonsProps {
  view: RoomView;
  actions: Actions;
  /** the person whose sheet is open */
  target: { id: string; name: string; bot?: boolean };
  /** closes the sheet */
  onDone: () => void;
}

/** a person's sheet: the host gives the role or takes it back; the co-host passes it on or gives it up */
export function CoHostButtons({ view, actions, target, onDone }: ButtonsProps) {
  if (!coHostOn(view) || target.bot) return null;
  const give = (memberId: string | null) => {
    onDone();
    void actions.setCoHost(memberId);
  };
  // the host, on someone else: goes inside the host's own list of buttons
  if (view.meId === view.hostId) {
    if (target.id === view.meId) return null;
    return isCoHost(view, target.id) ? (
      <button className="btn block" onClick={() => give(null)}>
        {`${COHOST.icon} Take co-host back`}
      </button>
    ) : (
      <>
        <button className="btn block" onClick={() => give(target.id)}>
          {`${COHOST.icon} Make co-host`}
        </button>
        <p className="muted small">Can pick the game and its rules</p>
      </>
    );
  }
  // the co-host: on themselves, or on anyone but the host
  if (!amCoHost(view) || target.id === view.hostId) return null;
  return (
    <div className="host-tools">
      <p className="label">{`${COHOST.icon} ${COHOST.name}`}</p>
      <div className="menu-buttons">
        {target.id === view.meId ? (
          <button className="btn block" onClick={() => give(null)}>
            Stop being co-host
          </button>
        ) : (
          <button className="btn block" onClick={() => give(target.id)}>
            {`Pass co-host to ${target.name}`}
          </button>
        )}
      </div>
    </div>
  );
}

/** the co-host's own note on top of the settings: what they may do, and the host's settings to read */
export function CoHostNote({ view, coinsOn }: { view: RoomView; coinsOn: boolean }) {
  const c = view.config;
  const fee = view.fee ?? 0;
  const bots = view.players.some((p) => p.bot);
  const isBluff = c.game !== 'crazy7' && c.game !== 'rang' && !isPlugged(c.game);
  // games whose bots have a level the host picks
  const levelled = isBluff || (isPlugged(c.game) && c.game !== 'chess');
  return (
    <section className="panel settings-summary">
      <p className="small" role="note" style={{ margin: '0 0 8px', color: 'var(--gold)', fontWeight: 700 }}>
        {`${COHOST.icon} You are the co-host: you ${COHOST.can}`}
      </p>
      {/* the host's settings, read-only, as every player sees them */}
      <div className="summary-chips">
        {coinsOn && <span>{c.stake > 0 ? (fee > 0 ? COIN_UI.stakeEach(c.stake) : `🪙 ${formatCoins(c.stake)} each`) : fee > 0 ? COIN_UI.noStake : '🆓 Free game'}</span>}
        {isBluff && c.bets && <span>🎲 Bets on calls</span>}
        {bots && levelled && <span>🤖 {BOT_LEVEL_NAMES[c.botLevel ?? 'expert']} bots</span>}
        {c.voice === false && <span>🔇 No voice</span>}
      </div>
      <p className="muted small">{COHOST_TEXT.locked}</p>
    </section>
  );
}
