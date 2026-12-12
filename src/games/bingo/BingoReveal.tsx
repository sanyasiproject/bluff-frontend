// Game over: every player's ticket revealed in a swipeable strip, by place, the winner's first with its lines glowing gold
import type { CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { MEDALS } from '../../lib/common';
import { bingoDoneLines, type BingoView } from '../../types';
import { BingoGrid } from './BingoGrid';

export function BingoReveal({ bv, ids, name, meId, marker }: { bv: BingoView; ids: string[]; name: (id: string) => string; meId: string; marker?: string }) {
  const called = new Set(bv.called);
  const shown = ids.filter((id) => bv.grids[id]);
  if (!shown.length) return null;
  const order = [...shown].sort((a, b) => (bv.places[a] ?? 99) - (bv.places[b] ?? 99));
  return (
    <section className="bg-reveal-wrap">
      <p className="bg-reveal-title">{`🎟️ Everyone's cards · ${bv.called.length} calls`}</p>
      <div className="bg-reveal" aria-label="Everyone's grids">
        {order.map((id, k) => {
          const grid = bv.grids[id];
          const done = bingoDoneLines(grid, bv.called);
          const won = id === bv.winner;
          const place = bv.places[id] ?? k + 1;
          const lines = Math.min(5, bv.lines[id] ?? done.length);
          return (
            <figure key={id} className={cx('bg-reveal-card', won && 'won', id === meId && 'mine')} style={{ '--i': k } as CSSProperties}>
              <figcaption>
                <span className="bg-reveal-medal">{MEDALS[place - 1] ?? `${place}th`}</span>
                {id === meId ? <b>You</b> : <b data-no-translate>{name(id)}</b>}
                <small>{won ? 'BINGO!' : lines === 1 ? '1 line' : `${lines} lines`}</small>
              </figcaption>
              <BingoGrid grid={grid} called={called} done={done} lit={lines} glow={won} small marker={id === meId ? marker : undefined} />
            </figure>
          );
        })}
      </div>
    </section>
  );
}
