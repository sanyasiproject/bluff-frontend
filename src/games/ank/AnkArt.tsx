// Ank Nishana chalk drawings: the scoring bullseye with an arrow in the middle, and a tiny worked step of tiles
import { cx } from '../../lib/cards';

/** chalk rings: exact 10 in the middle, within 5 → 7, within 10 → 5 */
export function Bullseye({ size = 112 }: { size?: number }) {
  return (
    <svg className="ak-eye" viewBox="0 0 120 120" width={size} height={size} aria-hidden>
      <circle cx="60" cy="60" r="56" className="r3" />
      <circle cx="60" cy="60" r="38" className="r2" />
      <circle cx="60" cy="60" r="19" className="r1" />
      <text x="60" y="66" className="t1">
        10
      </text>
      <text x="60" y="34" className="t2">
        7
      </text>
      <text x="60" y="15.5" className="t3">
        5
      </text>
      <g className="arrow">
        <line x1="64" y1="56" x2="104" y2="16" />
        <path d="M104 16 l-10 1 l3 3 z M104 16 l-1 10 l-3 -3 z" />
        <path d="M98 22 l8 -2 M94 26 l8 -2" />
      </g>
    </svg>
  );
}

const BIG = [25, 50, 75, 100];
const kind = (n: number, made?: boolean) => (made ? 'made' : BIG.includes(n) ? 'big' : '');

/** a worked step as tiles: 50 + 8 = 58 (the result is a new tile; am / bm mark made tiles used again) */
export function StepTiles({ a, am, sign, b, bm, r, hit }: { a: number; am?: boolean; sign: string; b: number; bm?: boolean; r: number; hit?: boolean }) {
  return (
    <span className="ak-rl-step" data-no-translate>
      <i className={kind(a, am)}>{a}</i>
      <em>{sign}</em>
      <i className={kind(b, bm)}>{b}</i>
      <em>=</em>
      <i className={cx('made', 'new', hit && 'hit')}>{r}</i>
    </span>
  );
}
