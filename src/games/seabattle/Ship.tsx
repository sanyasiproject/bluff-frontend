// Our own drawn warship in cell units: a grey hull with a pointed bow, deck houses, a gun and a mast; cracked and dark when sunk, ringed when it survived.
// Each player's ships wear their picked design (GAME_LOOKS seabattle 'ships'); the sunk, clash and survivor cues stay the same on every design
import type { ReactNode } from 'react';
import type { SeaShip } from '../../types';

/** the ship designs, in GAME_LOOKS order; navy = the grey warship */
export const SHIP_LOOKS = ['navy', 'wood', 'pirate', 'royal'] as const;
export type ShipLook = (typeof SHIP_LOOKS)[number];
/** a design id from the server, unknown ones back to the grey warship */
export const shipLook = (id: string | undefined): ShipLook => (SHIP_LOOKS as readonly string[]).includes(id ?? '') ? (id as ShipLook) : 'navy';

interface Props {
  ship: SeaShip;
  sunk?: boolean;
  /** game over and still afloat: a glowing ring round it */
  afloat?: boolean;
  bad?: boolean;
  className?: string;
  /** the owner's ship design */
  look?: string;
}

/** where the masts (sails, canopies) stand along a ship of length L */
const mastsOf = (L: number) => {
  const n = L >= 5 ? 3 : L >= 3 ? 2 : 1;
  return n === 1 ? [L / 2] : Array.from({ length: n }, (_, i) => 0.8 + (i * (L - 1.8)) / (n - 1));
};

/** a picked design's deck (over the hull; dimmed when sunk) */
function Deck({ look, L }: { look: ShipLook; L: number }): ReactNode {
  const masts = mastsOf(L);
  if (look === 'wood') {
    // Wooden: plank seams, cream sails bellied across the beam and a pennant at the stern
    return (
      <g className="sb-deco">
        <path d={`M0.42 0.36H${L - 0.55}M0.3 0.5H${L - 0.3}M0.42 0.64H${L - 0.55}`} stroke="#6d4220" strokeWidth="0.025" strokeOpacity="0.75" fill="none" />
        {masts.map((x) => (
          <g key={x}>
            <path d={`M${x} 0.1Q${x + 0.24} 0.5 ${x} 0.9`} stroke="#f5ecd7" strokeWidth="0.12" strokeLinecap="round" fill="none" />
            <circle cx={x} cy="0.5" r="0.06" fill="#5d3a1a" />
          </g>
        ))}
        <path d="M0.26 0.5l-0.24-0.11v0.22z" fill="#f5ecd7" />
      </g>
    );
  }
  if (look === 'pirate') {
    // Pirate: a gold rail, cannons out of both sides, black sails with a skull on the main one and the black flag
    const guns = Array.from({ length: Math.max(1, L - 1) }, (_, i) => 0.55 + i * ((L - 1.4) / Math.max(1, L - 2)));
    return (
      <g className="sb-deco">
        <path d={`M0.2 0.29H${L - 0.62}Q${L - 0.2} 0.37 ${L - 0.18} 0.5Q${L - 0.2} 0.63 ${L - 0.62} 0.71H0.2`} stroke="#e0b44a" strokeWidth="0.03" fill="none" />
        {guns.map((x) => (
          <path key={x} d={`M${x} 0.2v-0.08M${x} 0.8v0.08`} stroke="#111" strokeWidth="0.09" />
        ))}
        {masts.map((x, i) => (
          <g key={x}>
            <path d={`M${x} 0.1Q${x + 0.22} 0.5 ${x} 0.9`} stroke="#1b1b1b" strokeWidth="0.14" strokeLinecap="round" fill="none" />
            {i === Math.floor((masts.length - 1) / 2) && <circle cx={x + 0.1} cy="0.5" r="0.065" fill="#fafafa" />}
          </g>
        ))}
        <path d="M0.24 0.5l-0.24-0.13v0.26z" fill="#111" stroke="#fafafa" strokeWidth="0.015" />
      </g>
    );
  }
  // Shahi: an ivory barge with gold rails, peacock-blue canopies with gold tops, a blue runner and a peacock at the bow
  const rail: number[] = [];
  for (let x = 0.4; x < L - 0.6; x += 0.3) rail.push(x);
  return (
    <g className="sb-deco">
      <path d={`M0.32 0.5H${L - 0.65}`} stroke="#26a69a" strokeWidth="0.07" strokeOpacity="0.75" />
      {rail.map((x) => (
        <path key={x} d={`M${x} 0.27v0.001M${x} 0.73v0.001`} stroke="#c9962a" strokeWidth="0.06" strokeLinecap="round" />
      ))}
      {masts.map((x) => (
        <g key={x}>
          <circle cx={x} cy="0.5" r="0.2" fill="#00897b" stroke="#e8c15a" strokeWidth="0.045" />
          <circle cx={x} cy="0.5" r="0.065" fill="#e8c15a" />
        </g>
      ))}
      <circle cx={L - 0.2} cy="0.5" r="0.085" fill="#00897b" stroke="#e8c15a" strokeWidth="0.03" />
      <path d="M0.2 0.5l-0.16-0.18q-0.06 0.18 0 0.36z" fill="#e8c15a" />
    </g>
  );
}

/** a ship lying on the grid at its cells (horizontal drawn, vertical turned) */
export function Ship({ ship, sunk, afloat, bad, className, look }: Props) {
  const L = ship.len;
  const l = shipLook(look);
  const turn = ship.v ? `translate(${ship.x + 1} ${ship.y}) rotate(90)` : `translate(${ship.x} ${ship.y})`;
  const hull =
    l === 'wood'
      ? `M0.16 0.5Q0.16 0.22 0.55 0.2H${L - 0.6}Q${L - 0.08} 0.32 ${L - 0.06} 0.5Q${L - 0.08} 0.68 ${L - 0.6} 0.8H0.55Q0.16 0.78 0.16 0.5Z`
      : `M0.14 0.2H${L - 0.6}Q${L - 0.08} 0.32 ${L - 0.06} 0.5Q${L - 0.08} 0.68 ${L - 0.6} 0.8H0.14Q0.06 0.8 0.06 0.66V0.34Q0.06 0.2 0.14 0.2Z`;
  const houses = [];
  if (l === 'navy') for (let i = 0; i < Math.max(1, L - 2); i++) houses.push(<rect key={i} x={0.5 + i * 0.95} y="0.33" width={0.62} height="0.34" rx="0.06" className="sb-house" />);
  // the place sits on an outer group, so the sinking tilt (a CSS transform) can't move the ship off its cells
  return (
    <g transform={turn}>
      <g className={['sb-ship', l !== 'navy' && `lk-${l}`, sunk && 'sunk', afloat && 'afloat', bad && 'bad', className].filter(Boolean).join(' ')}>
        {afloat && <rect x="0.03" y="0.1" width={L - 0.06} height="0.8" rx="0.4" className="sb-afloat-glow" />}
        <path d={hull} className="sb-hull-shadow" transform="translate(0.04 0.06)" />
        <path d={hull} className="sb-hull" />
        {l === 'navy' ? (
          <>
            <path d={`M0.2 0.5H${L - 0.5}`} className="sb-deckline" />
            {houses}
            <circle cx={L - 0.8} cy="0.5" r="0.14" className="sb-gun" />
            <path d={`M${L - 0.8} 0.5h0.4`} className="sb-barrel" />
            <circle cx="0.3" cy="0.5" r="0.07" className="sb-mast" />
          </>
        ) : (
          <Deck look={l} L={L} />
        )}
        {afloat && <rect x="0.03" y="0.1" width={L - 0.06} height="0.8" rx="0.4" className="sb-afloat-ring" />}
        {sunk && <path d={`M${L * 0.3} 0.2l0.12 0.2l-0.1 0.12l0.14 0.28M${L * 0.7} 0.2l-0.1 0.2l0.12 0.12l-0.08 0.28`} className="sb-crack" />}
      </g>
    </g>
  );
}
