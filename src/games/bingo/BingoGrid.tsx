// A 5 × 5 Bingo ticket: printed B-I-N-G-O header, numbers on paper, dabber ink (or my marker) on called ones, highlighter through finished lines
import type { CSSProperties, ReactNode } from 'react';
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
  /** my marker design on my own card (GAME_LOOKS bingo): ink (the dab) when missing */
  marker?: string;
  onCell?: (i: number) => void;
}

/** the marker stamps other than the ink dab, drawn on a 100 × 100 box; translucent so the number reads through */
const MARKS: Record<string, ReactNode> = {
  star: <path d="M50 4 L64.1 32.6 L95.7 37.2 L72.8 59.4 L78.2 90.8 L50 76 L21.8 90.8 L27.2 59.4 L4.3 37.2 L35.9 32.6 Z" />,
  heart: <path d="M50 90 C18 68 4 48 11 29 C18 12 40 10 50 27 C60 10 82 12 89 29 C96 48 82 68 50 90 Z" />,
  fire: (
    <>
      <path d="M50 96 C25 96 13 80 15 61 C17 45 29 37 31 20 C39 28 42 36 42 43 C47 31 53 17 51 3 C68 16 86 37 86 61 C86 81 73 96 50 96 Z" />
      <path className="core" d="M50 93 C38 93 31 85 32 75 C33 65 41 61 43 51 C49 58 52 63 52 69 C56 65 58 59 58 55 C66 63 69 71 68 77 C67 87 60 93 50 93 Z" />
    </>
  ),
};

export function BingoGrid({ grid, called, done, lit, fresh, live, placing, glow, small, className, marker, onCell }: Props) {
  const Cell = small ? 'div' : 'button';
  const mark = marker ? MARKS[marker] : undefined;
  return (
    <div className={cx('bg-board', small && 'small', glow && 'glow', mark && `mk-${marker}`, className)} data-no-translate>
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
                {hit && (
                  <i className="bg-stamp" aria-hidden>
                    {mark && (
                      <svg className="bg-mark" viewBox="0 0 100 100">
                        {mark}
                      </svg>
                    )}
                  </i>
                )}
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
