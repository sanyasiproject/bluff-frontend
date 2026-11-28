// Fruit Slice Duel's "Last round" strip under the scoreboard: the previous item's times, fastest first, through the whole next item
import type { CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import type { FruitView } from '../../types';
import { bestOf, secs } from './Duel';

interface Props {
  r: NonNullable<FruitView['result']>;
  meId: string;
  colorOf: (id: string) => string;
  nameOf: (id: string) => string;
}

export function LastRound({ r, meId, colorOf, nameOf }: Props) {
  const struck = Object.entries(r.reactions)
    .filter((e): e is [string, number] => e[1] !== null)
    .sort((a, b) => a[1] - b[1]);
  const best = r.kind !== 'magnet' ? (r.winner ?? bestOf(r)) : undefined;
  return (
    <div className="fd-last" aria-live="off">
      <small>Last round</small>
      {struck.length === 0 && <span className="fd-last-none">Nobody</span>}
      {struck.map(([id, ms]) => (
        <span key={id} className={cx('fd-last-t', id === meId && 'me', id === best && 'best')} style={{ '--c': colorOf(id) } as CSSProperties}>
          <i />
          <b data-no-translate={id !== meId || undefined}>{nameOf(id)}</b>
          {` ${secs(ms)}`}
          {id === best && ' ⚡'}
          {r.kind === 'magnet' && ' 🧲'}
        </span>
      ))}
    </div>
  );
}
