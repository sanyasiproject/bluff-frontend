// Goti Kood rules in short lines, for the lobby's Help, the Rules page and the rules sheet
import { GOTI_STYLES, type GameConfig, type GotiStyle } from '../../types';
import { STYLE_NAMES } from './lib';

export function gotiRuleLines(): string[] {
  return [
    'Move your gotis diagonally forward on the dark squares.',
    "Jump over a rival's goti to capture it, and keep jumping if you can.",
    'Reach the far side to crown a king.',
    'Classic: kings step one square. Russian and International: kings fly along diagonals and men also capture backward.',
    'International: take the most pieces you can.',
    "You lose when you can't move.",
    'Draw by agreement, the same position three times, or 40 moves each with no capture (International: 25).',
    'White moves first.',
  ];
}

/** the style in play from the room's options */
export const gotiStyleOf = (config?: GameConfig): GotiStyle | null => {
  const s = config?.opts?.style;
  return GOTI_STYLES.includes(s as GotiStyle) ? (s as GotiStyle) : null;
};

export function GotiRules({ config }: { config?: GameConfig }) {
  const style = gotiStyleOf(config);
  const force = config?.opts?.force;
  return (
    <>
      {style && <p className="gt-rules-style">{`Style in play: ${STYLE_NAMES[style]}`}</p>}
      {force === false && <p className="gt-rules-style">Must capture: No</p>}
      <ul>
        {gotiRuleLines().map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </>
  );
}
