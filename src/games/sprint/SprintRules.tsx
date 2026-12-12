// Sadak Sprint rules: four little roads (change lane, nitro, what's on the road, ghosts and the line), then the short lines; lobby Help, Rules page and rules sheet
import '../../styles/land-sprint-rules.css';
import type { ReactNode } from 'react';
import { gameOpt, PARTY_COLORS, SPRINT_GRACE_MS, type GameConfig } from '../../types';

/** the short rules; race length and road follow the lobby options */
export function sprintRuleLines(config?: GameConfig): string[] {
  const mine = config?.game === 'sprint';
  const length = mine ? gameOpt<string>(config, 'length') : null;
  const traffic = mine ? gameOpt<string>(config, 'traffic') : null;
  const race =
    length === 'short'
      ? 'This race is short: about 45 seconds.'
      : length === 'normal'
        ? 'This race is normal length: about a minute.'
        : length === 'long'
          ? 'This race is long: about 90 seconds.'
          : 'A race takes about 45 seconds (Short), a minute (Normal) or 90 seconds (Long).';
  return [
    'Everyone drives the same road at the same time, after 3-2-1 GO.',
    race,
    "The other players are see-through ghosts: you can't bump into them, and they can't bump you.",
    'Three lanes: tap the top or bottom half of the road (or swipe up or down) to move one lane. A lane change takes a moment, so move early.',
    'The road bends; your car follows it by itself, you only change lane.',
    'Hold 💨 Nitro for a burst of speed. It burns fuel: you start with a little, and glowing nitro cans fill it up.',
    'Cones slow you down, potholes slow you even more, and oil spins you: no steering for a second.',
    ...(traffic === 'heavy' ? ['Busy road: more cones, oil and potholes.'] : traffic === null ? ['On a Busy road there are more cones, oil and potholes.'] : []),
    'Every car shows its place in the race (1, 2, 3, 4). The map on top shows where everyone is, and the seats on the left are in race order.',
    `First across the line wins. Once the first car is home, everyone else has ${Math.round(SPRINT_GRACE_MS / 1000)} seconds; then the rest are placed by how far they got.`,
  ];
}

const CONTROLS = [
  'Phone: tap the top or bottom half of the road, or swipe up or down, to change lane. Hold the 💨 Nitro button (bottom right) to boost.',
  'Keyboard: ↑ / ↓ or W / S to change lane, hold Space to boost.',
];

const [RED, BLUE, GREEN, GOLD] = PARTY_COLORS;
/** lane centres on the little roads */
const L = [13, 33, 53];

/** a small top-down car facing right, centred on (x, y) */
function MiniCar({ x, y, color, ghost = false, turn = 0 }: { x: number; y: number; color: string; ghost?: boolean; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(0.55)`} opacity={ghost ? 0.45 : 1}>
      {[[-15, -13.5], [-15, 8.5], [7, -13.5], [7, 8.5]].map(([wx, wy]) => (
        <rect key={`${wx}${wy}`} x={wx} y={wy} width="9" height="5" rx="1.6" fill="#16161c" />
      ))}
      <rect x="-21" y="-11" width="42" height="22" rx="8" fill={color} stroke={ghost ? '#fff' : 'rgba(0,0,0,.45)'} strokeWidth={ghost ? 1.6 : 1} strokeDasharray={ghost ? '3 2' : undefined} />
      <rect x="-21" y="-2.6" width="42" height="5.2" fill="#fff" opacity="0.32" />
      <path d="M3 -8.5Q10 0 3 8.5L-1 7.5V-7.5Z" fill="#1c2738" />
      <rect x="-16.5" y="-7" width="5" height="14" rx="2" fill="#1c2738" />
      <ellipse cx="19" cy="-7" rx="1.6" ry="2.4" fill="#fff59d" />
      <ellipse cx="19" cy="7" rx="1.6" ry="2.4" fill="#fff59d" />
    </g>
  );
}

/** the little road: asphalt, two dashed lane lines; children drawn on top */
function Road({ children }: { children: ReactNode }) {
  return (
    <svg className="sr-road" viewBox="0 0 140 66" aria-hidden>
      <rect x="0" y="0" width="140" height="66" rx="8" fill="#3b3f4a" />
      <path d="M0 1.5H140M0 64.5H140" stroke="#e53935" strokeWidth="3" strokeDasharray="7 7" />
      <path d="M0 23H140M0 43H140" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.4" strokeDasharray="8 6" />
      {children}
    </svg>
  );
}

const Cone = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-5" y="3" width="10" height="2.6" rx="1" fill="#e65100" />
    <path d="M-3.5 3L0 -7L3.5 3Z" fill="#ff9100" />
    <path d="M-2.2 -1H2.2L2.8 1H-2.8Z" fill="#fff" />
  </g>
);

const Can = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="10" fill="#40c4ff" opacity="0.25" />
    <circle r="7" fill="#40c4ff" opacity="0.35" />
    <rect x="-3.6" y="-6" width="7.2" height="12" rx="2" fill="#0288d1" stroke="#e1f5fe" strokeWidth="0.8" />
    <path d="M1 -3.6L-1.8 0.6H0.3L-0.9 4.2L2.1 -0.6H0Z" fill="#fff59d" />
  </g>
);

const Flame = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 -3Q-12 -5 -17 0Q-12 5 0 3Z" fill="#ff6d00" opacity="0.9" />
    <path d="M0 -1.6Q-7 -2 -9 0Q-7 2 0 1.6Z" fill="#fff9c4" />
  </g>
);

function Pic({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <figure className="sr-pic">
      <Road>{children}</Road>
      <figcaption>
        {title}
        <small>{sub}</small>
      </figcaption>
    </figure>
  );
}

/** the rules as four little roads */
export function SprintRulePics() {
  return (
    <div className="sr-pics">
      <Pic title="1 · Change lane" sub="Tap the top or bottom half">
        <rect x="0" y="3" width="140" height="30" fill="#fff" opacity="0.08" />
        <circle cx="118" cy="15" r="7" fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.4" />
        <circle cx="118" cy="15" r="2.6" fill="#fff" />
        <Cone x={104} y={L[1]} />
        <path d="M50 30Q66 30 74 18" fill="none" stroke="#fff" strokeWidth="1.8" strokeDasharray="3 3" strokeLinecap="round" />
        <path d="M70 15L78 13L76 21Z" fill="#fff" />
        <MiniCar x={36} y={L[1]} color={BLUE} />
      </Pic>
      <Pic title="2 · Grab nitro" sub="Cans fill your 💨 fuel">
        <path d="M4 28H24M8 38H26M2 33H18" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.4" strokeLinecap="round" />
        <Flame x={36} y={L[1]} />
        <MiniCar x={48} y={L[1]} color={GOLD} />
        <Can x={104} y={L[1]} />
        <Can x={122} y={L[2]} />
      </Pic>
      <Pic title="3 · Mind the road" sub="Cones and potholes slow you, oil spins you">
        <Cone x={24} y={L[0]} />
        <ellipse cx="52" cy={L[2]} rx="9" ry="6" fill="#6d7280" />
        <ellipse cx="52" cy={L[2]} rx="7" ry="4.4" fill="#111318" />
        <path d="M84 29Q88 24 98 26Q108 24 112 31Q114 38 104 40Q94 42 88 39Q81 36 84 29Z" fill="#0b0b10" />
        <path d="M90 30Q96 28 102 30" stroke="#b388ff" strokeWidth="1.2" fill="none" opacity="0.8" />
        <MiniCar x={98} y={L[1]} color={RED} turn={35} />
        <path d="M84 20A16 16 0 0 1 112 20M112 46A16 16 0 0 1 84 46" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.3" strokeLinecap="round" />
      </Pic>
      <Pic title="4 · Ghosts and the line" sub="Ghosts can't hit you; first across wins">
        {Array.from({ length: 22 }, (_, i) => (
          <rect key={i} x={116 + (i % 2) * 6} y={Math.floor(i / 2) * 6} width="6" height="6" fill={(i + Math.floor(i / 2)) % 2 ? '#111' : '#fff'} />
        ))}
        <MiniCar x={72} y={L[1]} color={BLUE} />
        <MiniCar x={84} y={L[1]} color={GREEN} ghost />
        <MiniCar x={40} y={L[2]} color={GOLD} />
      </Pic>
    </div>
  );
}

export function SprintRules({ config }: { config?: GameConfig }) {
  return (
    <div className="sr-rules">
      <SprintRulePics />
      <ul>
        {sprintRuleLines(config).map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <section className="sr-sec">
        <h4>Controls</h4>
        {CONTROLS.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
    </div>
  );
}
