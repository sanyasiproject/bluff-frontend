// Shared seats (Pair up) in the landscape lobby: each side a card on the rail with up to 2 people; tap a side with room to move there, 🔄 to ask someone to swap sides
import { cx } from '../lib/cards';
import { selfId } from '../lib/seatShare';
import type { PublicPlayer, RoomView } from '../types';
import { Avatar } from './Avatar';
import { CoHostCrown } from './CoHost';

/** one spot on the rail: a side (its index and people) */
export interface SideSpot {
  index: number;
  people: PublicPlayer[];
}

/** my side at the near rail, the others round the far rail in seat order after mine */
export function sideSpots(view: RoomView, sides: string[][]): { near: SideSpot | null; far: SideSpot[] } {
  const me = selfId(view);
  const spot = (ids: string[], index: number): SideSpot => ({
    index,
    people: ids.flatMap((id) => view.players.filter((p) => p.id === id)),
  });
  const mine = sides.findIndex((ids) => ids.includes(me));
  const n = sides.length;
  const base = mine >= 0 ? mine : n - 1;
  const far = Array.from({ length: mine >= 0 ? n - 1 : n }, (_, k) => (base + 1 + k) % n).map((i) => spot(sides[i], i));
  return { near: mine >= 0 ? spot(sides[mine], mine) : null, far };
}

interface CardProps {
  view: RoomView;
  side: SideSpot;
  isHost: boolean;
  /** I play and could move here */
  canMove: boolean;
  onMove: () => void;
  /** a free place I can't move to: add a bot or invite */
  onOpen: () => void;
  onPlayer: (id: string) => void;
  onRemove: (id: string, name: string) => void;
  /** I play on another side: ask one of this side's people to swap sides with me */
  onSwap?: ((id: string) => void) | null;
  /** the one on this side I've asked to swap, while they answer */
  askedId?: string | null;
}

/** a side on the rail: its number, up to 2 avatars with names, and a "+" while it has room */
export function SideCard({ view, side, isHost, canMove, onMove, onOpen, onPlayer, onRemove, onSwap, askedId }: CardProps) {
  const me = selfId(view);
  const mine = side.people.some((p) => p.id === me);
  const asked = side.people.find((p) => p.id === askedId) ?? null;
  return (
    <div className={cx('side-card', mine && 'mine', side.people.length === 0 && 'empty')}>
      <span className={cx('side-tag', asked && 'asked')}>{mine ? 'Your side' : asked ? `Asked ${asked.name}…` : `Side ${side.index + 1}`}</span>
      <div className="side-row">
        {side.people.map((p) => (
          <div key={p.id} className={cx('side-member', p.id === me && 'me', !p.connected && 'offline')}>
            {p.id === view.hostId && (
              <span className="room-crown" aria-label="Host">
                👑
              </span>
            )}
            <CoHostCrown view={view} id={p.id} />
            <button type="button" className="side-face" aria-label={`${p.name}'s profile`} disabled={p.bot} onClick={() => onPlayer(p.id)}>
              <Avatar name={p.name} avatar={p.avatar} bot={p.bot} member={p.id} />
              {p.id !== view.hostId && !p.bot && (
                <span className={cx('side-ready', p.ready ? 'yes' : 'no')} aria-label={p.ready ? 'Ready' : 'Not ready'}>
                  {p.ready ? '✅' : '⏳'}
                </span>
              )}
            </button>
            <span className="side-name" data-no-translate>
              {p.name}
            </span>
            {p.bot && isHost && (
              <button type="button" className="room-x" aria-label={`Remove ${p.name}`} onClick={() => onRemove(p.id, p.name)}>
                ✕
              </button>
            )}
            {onSwap && (
              <button
                type="button"
                className="room-swap side-swap"
                disabled={asked === p}
                aria-label={asked === p ? `Asked ${p.name} to swap sides` : `Swap sides with ${p.name}`}
                title={asked === p ? `Asked ${p.name} to swap sides` : `Swap sides with ${p.name}`}
                onClick={() => onSwap(p.id)}
              >
                {asked === p ? '⏳' : '🔄'}
              </button>
            )}
          </div>
        ))}
        {side.people.length < 2 && (
          <button type="button" className={cx('side-slot', canMove && 'go')} onClick={canMove ? onMove : onOpen}>
            <span className="open-ring">{canMove ? '⇄' : '+'}</span>
            <span className="side-slot-label">{canMove ? 'Move here' : 'Open'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
