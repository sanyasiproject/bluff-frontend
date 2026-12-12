// The cartoon bomb: a glossy black ball with a face, a fuse with a sparking tip and smoke puffs; hotter glow by heat stage.
// It wears its holder's design (GAME_LOOKS bomb 'bomb'): only the body changes; the face, sweat, heat glow, fuse, spark and smoke stay
import { memo } from 'react';

/** the bomb designs, in GAME_LOOKS order; classic = the black ball */
export const BOMB_LOOKS = ['classic', 'patakha', 'nariyal', 'robo'] as const;
export type BombLook = (typeof BOMB_LOOKS)[number];
/** a design id from the server, unknown ones back to the classic ball */
export const bombLook = (id: string | undefined): BombLook => (BOMB_LOOKS as readonly string[]).includes(id ?? '') ? (id as BombLook) : 'classic';

/** the coconut's fibres: meridians from its top to its bottom, light and dark in turn */
const FIBRES = [-0.92, -0.74, -0.55, -0.36, -0.17, 0.02, 0.21, 0.4, 0.59, 0.78, 0.95].map((k, i) => ({ d: `M0 -35Q${(k * 88).toFixed(1)} 8 0 51`, light: i % 2 === 0 }));
/** the firecracker's body: a paper cylinder seen a little from above */
const CRACKER = 'M-32 -34V47A32 7 0 0 0 32 47V-34Z';
const ROBO = 'M-40 -12a22 22 0 0 1 22-22h36a22 22 0 0 1 22 22v42a22 22 0 0 1-22 22h-36a22 22 0 0 1-22-22Z';

/** the body of a picked design, under the face: the heat glow is drawn over it in the same shape */
function Body({ look, heat }: { look: BombLook; heat: number }) {
  const hot = heat > 0 ? { fill: 'url(#bp-hot)', opacity: 0.35 + heat * 0.2, className: 'bp-hot' } : null;
  if (look === 'patakha') {
    // Patakha: a fat teal paper cracker with gold bands, a gold top and a twist of paper round the fuse
    return (
      <>
        <path d={CRACKER} fill="url(#bp-cracker)" stroke="#00352c" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M-32 -26A32 7 0 0 0 32 -26V-19A32 7 0 0 1 -32 -19ZM-32 35A32 7 0 0 0 32 35V42A32 7 0 0 1 -32 42Z" fill="url(#bp-gold)" />
        {[[-21, -7], [21, 20], [-22, 25], [16, -11]].map(([x, y]) => (
          <path key={`${x},${y}`} d={`M${x} ${y - 4}l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2z`} fill="#ffe082" />
        ))}
        {hot && <path d={CRACKER} {...hot} />}
        <ellipse cy="-34" rx="32" ry="7" fill="url(#bp-gold)" stroke="#7a5200" strokeWidth="1.4" />
        <ellipse cx="-3" cy="-35" rx="18" ry="3" fill="#fff8d6" opacity="0.55" />
        <path d="M-6.5 -34.5L-3 -46H3L6.5 -34.5Z" fill="#fff3c4" stroke="#8d6e00" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M-4.5 -40l9 2M-4 -44l8 2" stroke="#8d6e00" strokeWidth="0.9" opacity="0.6" />
        <rect x="-26" y="-18" width="7" height="50" rx="3.5" fill="#fff" opacity="0.22" />
      </>
    );
  }
  if (look === 'nariyal') {
    // Nariyal: a hairy brown coconut, fibres running top to bottom, its three dark eyes and a tuft round the fuse
    return (
      <>
        <circle r="44" cy="8" fill="url(#bp-coco)" stroke="#2a1608" strokeWidth="1.4" />
        {FIBRES.map((f) => (
          <path key={f.d} d={f.d} fill="none" stroke={f.light ? '#d9a066' : '#2a1608'} strokeOpacity={f.light ? 0.5 : 0.35} strokeWidth={f.light ? 1.7 : 1.3} strokeDasharray={f.light ? '6 3 9 4' : '4 5'} />
        ))}
        {hot && <circle r="44" cy="8" {...hot} />}
        <circle cx="-8" cy="-24" r="3.4" fill="#2a1608" />
        <circle cx="8" cy="-24" r="3.4" fill="#2a1608" />
        <circle cx="0" cy="-17" r="3" fill="#2a1608" />
        <path d="M-10 -32Q-5 -48 0 -45Q5 -48 10 -32Z" fill="#8d5a2b" stroke="#2a1608" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M-4 -40l-7-6M3 -41l7-7M-1 -44l-1-7M6 -36l9-3" stroke="#c48a4e" strokeWidth="1.4" strokeLinecap="round" />
        <ellipse cx="-19" cy="-8" rx="10" ry="6" fill="#fff" opacity="0.22" transform="rotate(-35 -19 -8)" />
      </>
    );
  }
  // Robo: a riveted steel box with a dark screen for a face, side bolts and the brass fuse cap
  return (
    <>
      <rect x="-47" y="2" width="8" height="18" rx="3" fill="#607d8b" stroke="#263238" strokeWidth="1.2" />
      <rect x="39" y="2" width="8" height="18" rx="3" fill="#607d8b" stroke="#263238" strokeWidth="1.2" />
      <path d={ROBO} fill="url(#bp-steel)" stroke="#263238" strokeWidth="2" />
      <rect x="-31" y="-7" width="62" height="44" rx="13" fill="#1c2a33" stroke="#546e7a" strokeWidth="2.2" />
      <path d="M-25 2h50M-26 14h52M-25 26h50" stroke="#4dd0e1" strokeOpacity="0.12" strokeWidth="2" />
      {/* the heat glows over the screen too, so it reads as plainly as on the ball */}
      {hot && <path d={ROBO} {...hot} />}
      {[[-32, -24], [32, -24], [-32, 44], [32, 44]].map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="2.6" fill="#eceff1" stroke="#37474f" strokeWidth="1" />
      ))}
      <rect x="-12" y="-45" width="24" height="14" rx="4" fill="#3a4050" />
      <rect x="-12" y="-45" width="24" height="4.5" rx="2.2" fill="#7b8396" />
      <path d="M-30 -22q8-10 22-11" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" fill="none" />
    </>
  );
}

function BombSvg({ heat, look }: { heat: number; look: BombLook }) {
  const worried = heat >= 2;
  return (
    <svg className="bp-bomb-svg" viewBox="-60 -86 120 146" aria-hidden>
      <defs>
        <radialGradient id="bp-ball" cx="0.34" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#6c7488" />
          <stop offset="0.35" stopColor="#2c3140" />
          <stop offset="1" stopColor="#07080c" />
        </radialGradient>
        <radialGradient id="bp-hot" cx="0.5" cy="0.6" r="0.6">
          <stop offset="0" stopColor="#ff3d00" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff3d00" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="bp-spark" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fffde7" />
          <stop offset="0.35" stopColor="#ffd54a" />
          <stop offset="1" stopColor="#ff6d00" stopOpacity="0" />
        </radialGradient>
        {look === 'patakha' && (
          <>
            <linearGradient id="bp-cracker" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#00594f" />
              <stop offset="0.3" stopColor="#1fa596" />
              <stop offset="0.42" stopColor="#7fd3c9" />
              <stop offset="0.58" stopColor="#1fa596" />
              <stop offset="1" stopColor="#003d34" />
            </linearGradient>
            <linearGradient id="bp-gold" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#a87412" />
              <stop offset="0.4" stopColor="#ffe08a" />
              <stop offset="1" stopColor="#9c6b0a" />
            </linearGradient>
          </>
        )}
        {look === 'nariyal' && (
          <radialGradient id="bp-coco" cx="0.36" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#b07a45" />
            <stop offset="0.5" stopColor="#7a4a22" />
            <stop offset="1" stopColor="#3e230d" />
          </radialGradient>
        )}
        {look === 'robo' && (
          <linearGradient id="bp-steel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#dfe6ea" />
            <stop offset="0.45" stopColor="#9fb0b9" />
            <stop offset="1" stopColor="#4f636e" />
          </linearGradient>
        )}
      </defs>
      <ellipse cx="4" cy="54" rx="34" ry="6" fill="#000" opacity="0.35" />
      {look === 'classic' ? (
        <>
          <circle r="44" cy="8" fill="url(#bp-ball)" />
          {heat > 0 && <circle r="44" cy="8" fill="url(#bp-hot)" opacity={0.35 + heat * 0.2} className="bp-hot" />}
          <rect x="-12" y="-45" width="24" height="14" rx="4" fill="#3a4050" />
          <rect x="-12" y="-45" width="24" height="4.5" rx="2.2" fill="#7b8396" />
          <ellipse cx="-17" cy="-12" rx="12" ry="7" fill="#fff" opacity="0.35" transform="rotate(-35 -17 -12)" />
          <circle cx="-25" cy="1" r="2.8" fill="#fff" opacity="0.45" />
        </>
      ) : (
        <Body look={look} heat={heat} />
      )}
      {/* the face: calm, then sweating as it heats up */}
      <ellipse cx="-11" cy="10" rx="5" ry={worried ? 8 : 7} fill="#fff" />
      <ellipse cx="11" cy="10" rx="5" ry={worried ? 8 : 7} fill="#fff" />
      <circle cx="-10" cy={worried ? 8 : 12} r="2.8" fill="#111" />
      <circle cx="12" cy={worried ? 8 : 12} r="2.8" fill="#111" />
      {worried ? (
        <ellipse cx="1" cy="29" rx="6" ry="4.5" fill="#111" stroke="#fff" strokeWidth="2" />
      ) : (
        <path d="M-9 26q10 7 20 0" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      )}
      {heat >= 1 && <path d="M28 -6q4 7 0 10q-4 -3 0 -10Z" fill="#81d4fa" />}
      {/* the fuse and its spark */}
      <path className="bp-fuse" d="M0 -45c2 -14 18 -20 26 -12" stroke="#c8a165" strokeWidth="3.6" strokeLinecap="round" fill="none" />
      <path d="M0 -45c2 -14 18 -20 26 -12" stroke="#6d4c2a" strokeWidth="3.6" strokeDasharray="2 3" strokeLinecap="round" fill="none" opacity="0.6" />
      <g className="bp-spark" transform="translate(27 -58)">
        <circle r="13" fill="url(#bp-spark)" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <path key={a} d="M0 -5V-12" stroke="#ffe082" strokeWidth="1.6" strokeLinecap="round" transform={`rotate(${a})`} />
        ))}
        <circle r="3" fill="#fffde7" />
      </g>
      <g className="bp-smoke">
        <circle cx="36" cy="-70" r="6" fill="#fff" opacity="0.4" />
        <circle cx="44" cy="-79" r="4.5" fill="#fff" opacity="0.3" />
      </g>
    </svg>
  );
}

/** the bomb in its holder's design */
export const BombArt = memo(function BombArt({ heat, look }: { heat: number; look?: string }) {
  return <BombSvg heat={heat} look={bombLook(look)} />;
});

/** the comic blast: a jagged star, smoke balls and BOOM lettering */
export function Blast() {
  const pts = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 ? 34 : 60;
    return `${Math.cos(a) * r},${Math.sin(a) * r}`;
  }).join(' ');
  return (
    <svg className="bp-blast-svg" viewBox="-80 -80 160 160" aria-hidden>
      <circle r="70" fill="#455a64" opacity="0.55" className="bp-smokeball" />
      <polygon points={pts} fill="#ff6d00" stroke="#ffd54a" strokeWidth="5" strokeLinejoin="round" />
      <polygon points={pts} fill="#ffd54a" transform="scale(0.55)" />
      <text y="9" textAnchor="middle" fontSize="27" fontWeight="900" fill="#b71c1c" stroke="#fff" strokeWidth="1.5" fontFamily="system-ui, sans-serif">
        BOOM!
      </text>
    </svg>
  );
}
