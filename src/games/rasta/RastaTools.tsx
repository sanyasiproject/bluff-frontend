// Rasta Rok's controls beside the board: the 🧱 Wall switch with walls left, then Turn and a big ✓ Place for the ghost wall
import { cx } from '../../lib/cards';

interface Props {
  left: number;
  /** my turn and nothing is being sent */
  live: boolean;
  mode: 'step' | 'wall';
  hasGhost: boolean;
  ok: boolean;
  onMode: () => void;
  onTurn: () => void;
  onPlace: () => void;
}

export function RastaTools({ left, live, mode, hasGhost, ok, onMode, onTurn, onPlace }: Props) {
  const wall = mode === 'wall';
  return (
    <div className={cx('rr-tools', wall && 'on')}>
      <button
        type="button"
        className={cx('rr-tool rr-wall-btn', wall && 'on')}
        disabled={!live || (left <= 0 && !wall)}
        aria-pressed={wall}
        aria-label={wall ? 'Back to stepping' : `Place a wall, ${left} left`}
        onClick={onMode}
      >
        <span className="rr-tool-ic">{wall ? '👣' : '🧱'}</span>
        <small>{wall ? 'Step' : 'Wall'}</small>
        {!wall && <b className="rr-left">{left}</b>}
      </button>
      {wall && (
        <>
          <button type="button" className="rr-tool" disabled={!hasGhost} aria-label="Turn the wall" onClick={onTurn}>
            <span className="rr-tool-ic">⟳</span>
            <small>Turn</small>
          </button>
          <button type="button" className={cx('rr-tool rr-place', hasGhost && (ok ? 'ready' : 'nope'))} disabled={!hasGhost} aria-label="Place the wall" onClick={onPlace}>
            <span className="rr-tool-ic">{hasGhost && !ok ? '✕' : '✓'}</span>
            <small>Place</small>
          </button>
        </>
      )}
    </div>
  );
}

/** a grid of little stone blocks for walls left */
export function Bricks({ left, total }: { left: number; total: number }) {
  return (
    <span className="rr-bricks" role="img" aria-label={`${left} walls left`}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={cx(i >= left && 'used')} />
      ))}
    </span>
  );
}
