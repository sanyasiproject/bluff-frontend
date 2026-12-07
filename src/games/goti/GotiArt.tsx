// Goti Kood pieces: glossy wooden coins with grain rings like the carrom coins, kings with a gold crown
import { cx } from '../../lib/cards';
import type { GotiSide } from '../../types';

const RING: Record<GotiSide, string> = { w: '#b8935c', b: '#5f4c3e' };

/** the gradients, defined once while the table is open */
export function GotiDefs() {
  const g = (k: string, a: string, b: string, c: string) => (
    <radialGradient id={`gt-${k}`} cx="0.36" cy="0.3" r="0.8">
      <stop offset="0" stopColor={a} />
      <stop offset="0.5" stopColor={b} />
      <stop offset="1" stopColor={c} />
    </radialGradient>
  );
  return (
    <svg className="gt-defs" width="0" height="0" aria-hidden focusable="false">
      <defs>
        {g('w', '#fffdf5', '#f0dfbd', '#bf9e6b')}
        {g('b', '#6b5a4c', '#2a211b', '#0b0806')}
        <linearGradient id="gt-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="0.55" stopColor="#ffc93c" />
          <stop offset="1" stopColor="#b7791f" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** one goti (a man, or a king with a crown) drawn to fill its box */
export function GotiCoin({ side, king, className }: { side: GotiSide; king?: boolean; className?: string }) {
  return (
    <svg className={cx('gt-coin', className)} viewBox="-50 -50 100 100" aria-hidden>
      <circle cx="4" cy="7" r="42" fill="#000" opacity="0.35" />
      <circle r="42" fill={`url(#gt-${side})`} />
      <circle r="30" fill="none" stroke={RING[side]} strokeWidth="3.6" opacity="0.85" />
      <circle r="18" fill="none" stroke={RING[side]} strokeWidth="2.8" opacity="0.6" />
      <ellipse cx="-13" cy="-17" rx="17" ry="9" fill="#fff" opacity={side === 'w' ? 0.6 : 0.28} transform="rotate(-30 -13 -17)" />
      {king && (
        <g className="gt-crown">
          <path d="M-21 9 L-24 -15 L-11 -3 L0 -21 L11 -3 L24 -15 L21 9 Z" fill="url(#gt-gold)" stroke="#8a5a12" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="-21" y="9" width="42" height="8" rx="2" fill="url(#gt-gold)" stroke="#8a5a12" strokeWidth="2.5" />
          <circle cx="0" cy="-21" r="3.5" fill="#e53935" />
        </g>
      )}
    </svg>
  );
}

/** a small coin for the seat chips and the "You are" banner */
export function GotiChip({ side }: { side: GotiSide }) {
  return (
    <span className="gt-chip">
      <GotiCoin side={side} />
    </span>
  );
}
