// A 5 × 5 Bingo ticket: printed B-I-N-G-O header, numbers on paper, dabber ink on called ones, highlighter through finished lines
import type { CSSProperties } from 'react';
import { cx } from '../../lib/cards';
import { BINGO_MAX, BINGO_WORD } from '../../types';
import { lineStroke } from './lib';

interface Props {
  /** 25 cells, 0 empty */
  grid: readonly number[];
  called: ReadonlySet<number>;
  /** finished lines (indexes into BINGO_LINES) */
  done: readonly number[];
  /** letters lit (lines, up to 5) */
  lit: number;
  /** the number just called, stamped with a bounce */
  fresh?: number | null;
  /** taps go to onCell */
  live?: boolean;
  /** setup: empty cells show where the next number goes */
  placing?: number | null;
  /** game over: finished lines glow */
  glow?: boolean;
  small?: boolean;
  className?: string;
  onCell?: (i: number) => void;
}

export function BingoGrid({ grid, called, done, lit, fresh, live, placing, glow, small, className, onCell }: Props) {
  const Cell = small ? 'div' : 'button';
  return (
    <div className={cx('bg-board', small && 'small', glow && 'glow', className)} data-no-translate>
      <div className="bg-ticket">
        <div className="bg-letters" aria-label={`${Math.min(lit, 5)} of 5 letters lit`}>
          {BINGO_WORD.split('').map((ch, i) => (
            <b key={`${i}-${i < lit}`} className={cx('bg-letter', i < lit && 'on')} style={{ '--i': i } as CSSProperties}>
              {ch}
            </b>
          ))}
        </div>
        <div className="bg-grid">
          {grid.map((n, i) => {
            const hit = n > 0 && called.has(n);
            const canTap = !!live && (placing !== undefined ? true : n > 0 && !hit);
            return (
              <Cell
                key={i}
                className={cx('bg-cell', n === 0 && 'empty', hit && 'hit', n > 0 && n === fresh && 'fresh', canTap && 'tap')}
                style={{ '--k': (i % 5) + Math.floor(i / 5) } as CSSProperties}
                {...(small
                  ? {}
                  : {
                      type: 'button' as const,
                      disabled: !canTap,
                      onClick: () => onCell?.(i),
                      'aria-label': n ? (hit ? `${n}, called` : `${n}`) : placing ? `Put ${placing} here` : 'Empty',
                    })}
              >
                {hit && <i className="bg-stamp" aria-hidden />}
                {n > 0 ? <span className="bg-num">{n}</span> : placing ? <span className="bg-ghost">{placing}</span> : null}
              </Cell>
            );
          })}
          {done.map((li) => {
            const s = lineStroke(li);
            return (
              <i
                key={li}
                className="bg-strike"
                style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.len}%`, transform: `rotate(${s.rot}deg)` } as CSSProperties}
                aria-hidden
              >
                <i />
              </i>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** the watchers' board: 1 to 25 in order, called ones stamped */
export const CALL_BOARD: readonly number[] = Array.from({ length: BINGO_MAX }, (_, i) => i + 1);

/** a bingo ball's colour for a number, so recent calls are easy to tell apart */
export const BALL_HUES = ['#e2246f', '#f07a12', '#0a9e86', '#7446e8', '#1f7fdc'];
export const ballHue = (n: number) => BALL_HUES[(Math.max(1, n) - 1) % BALL_HUES.length];

/** a glossy bingo ball: coloured shell, white label with the number */
export function Ball({ n, size, className }: { n: number; size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  return (
    <span className={cx('bg-ballx', size ?? 'md', className)} style={{ '--bh': ballHue(n) } as CSSProperties} data-no-translate>
      <b>{n}</b>
    </span>
  );
}
