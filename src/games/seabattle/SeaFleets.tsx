// Game over: every player's sea in a swipeable strip, by place, with the whole fleet (sunk or still afloat) and every shot fired at it
import type { CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { MEDALS } from '../../lib/common';
import type { SeaView } from '../../types';
import { SeaGrid } from './SeaGrid';

interface Props {
  bv: SeaView;
  /** players in seat order */
  ids: string[];
  name: (id: string) => string;
  colorOf: (id: string) => string;
  /** each player's ship design */
  lookOf: (id: string) => string;
  meId: string;
}

export function SeaFleets({ bv, ids, name, colorOf, lookOf, meId }: Props) {
  const shown = ids.filter((id) => bv.seas[id]);
  if (!shown.length) return null;
  const order = [...shown].sort((a, b) => (bv.places[a] ?? 99) - (bv.places[b] ?? 99));
  return (
    <section className="sb-fleets-wrap">
      <p className="sb-fleets-title">🌊 All fleets</p>
      <div className="sb-fleets" aria-label="All fleets">
        {order.map((id, k) => {
          const sea = bv.seas[id];
          const left = sea.afloat.length;
          const place = bv.places[id] ?? k + 1;
          return (
            <figure key={id} className={cx('sb-fleet', id === meId && 'mine', left > 0 && 'alive')} style={{ '--pc': colorOf(id), '--i': k } as CSSProperties}>
              <figcaption>
                <span className="sb-fleet-medal">{MEDALS[place - 1] ?? `${place}th`}</span>
                <i className="sb-fleet-dot" aria-hidden />
                {id === meId ? <b>You</b> : <b data-no-translate>{name(id)}</b>}
              </figcaption>
              <SeaGrid board={sea} small over look={lookOf(id)} />
              <small>{left ? `🚢 ${left} ship${left === 1 ? '' : 's'} left` : '🌊 All sunk'}</small>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
