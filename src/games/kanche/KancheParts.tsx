// Kanche Jhatka table pieces: the round header, tilt arrows, gift chips, flying points and the seat rows
import type { CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { KANCHE_DIRS, KANCHE_GREY, type KancheDir, type KancheView } from '../../types';
import { DIR_ARROW, kancheColourName, kancheHex, KANCHE_SYMBOLS } from './lib';

/** a small marble with its colour-blind mark, for chips and banners */
export function MiniMarble({ colour }: { colour: number }) {
  return (
    <i className={cx('kc-mini', colour === KANCHE_GREY ? 'grey' : `sym-${KANCHE_SYMBOLS[colour] ?? 'dot'}`)} style={{ ['--c' as string]: kancheHex(colour) } as CSSProperties} aria-hidden>
      <i className="kc-sym" />
    </i>
  );
}

/** "Chakkar 3/14", gold "Aakhri Chakkar" in the last round */
export function RoundPill({ round, supply }: { round: number; supply: number }) {
  const last = round >= supply;
  return (
    <span key={last ? 'last' : 'round'} className={cx('kc-round', last && 'last')} role="status">
      {last ? 'Aakhri Chakkar' : `Chakkar ${round}/${supply}`}
    </span>
  );
}

const ARROW_NAME: Record<KancheDir, string> = { up: 'Tilt up', down: 'Tilt down', left: 'Tilt left', right: 'Tilt right' };

/** the 4 tilt buttons outside the tray edges: tap picks (preview), tap again tilts */
export function TiltArrows({ pick, live, onTap }: { pick: KancheDir | null; live: boolean; onTap: (dir: KancheDir) => void }) {
  return (
    <>
      {KANCHE_DIRS.map((d) => (
        <button key={d} className={cx('kc-arrow', `at-${d}`, pick === d && 'picked', live && 'live')} disabled={!live} aria-label={pick === d ? `${ARROW_NAME[d]} now` : ARROW_NAME[d]} onClick={() => onTap(d)}>
          {pick === d ? '✓' : DIR_ARROW[d]}
        </button>
      ))}
    </>
  );
}

/** red chips: this tilt would lock someone else's marbles */
export function GiftChips({ byColour, mine }: { byColour: Record<number, number>; mine: number }) {
  const gifts = Object.entries(byColour)
    .map(([c, n]) => [Number(c), n] as const)
    .filter(([c, n]) => c !== mine && c !== KANCHE_GREY && n > 0);
  const own = byColour[mine] ?? 0;
  if (!gifts.length && !own) return null;
  return (
    <div className="kc-chips" role="status">
      {own > 0 && <span className="kc-chip good">{`LOCK +${own}`}</span>}
      {gifts.map(([c, n]) => (
        <span key={c} className="kc-chip gift" style={{ ['--c' as string]: kancheHex(c) } as CSSProperties}>
          {`GIFT +${n} ${kancheColourName(c)}`}
        </span>
      ))}
    </div>
  );
}

/** "+3" points rising from the locked group and flying to the owner's rail */
export interface Flyer {
  key: string;
  n: number;
  colour: number;
  /** where it starts on the tray (%), and which rail it flies to */
  x: number;
  y: number;
  side: 'l' | 'r';
}

export function Flyers({ items }: { items: Flyer[] }) {
  return (
    <>
      {items.map((f) => (
        <span key={f.key} className={cx('kc-fly', `to-${f.side}`)} style={{ left: `${f.x}%`, top: `${f.y}%`, ['--c' as string]: kancheHex(f.colour) } as CSSProperties} aria-hidden>
          {`+${f.n}`}
        </span>
      ))}
    </>
  );
}

/** the rows under a player's score: marbles left, lost, last tilt */
export function SeatRows({ kv, id }: { kv: KancheView; id: string }) {
  const dir = kv.lastDir[id];
  const lost = kv.lost[id] ?? 0;
  return (
    <span className="kc-seat-rows">
      <span className="kc-left" title="Marbles left">{`${kv.left[id] ?? 0} left`}</span>
      {lost > 0 && <span className="kc-lost" title="Marbles lost">{`${lost} lost`}</span>}
      {dir && (
        <span className="kc-dir" title="Last tilt">
          {DIR_ARROW[dir]}
        </span>
      )}
    </span>
  );
}
