// Sikka Line rules in short lines, for the lobby's Help, the Rules page and the rules sheet
import type { GameConfig } from '../../types';

export function sikkaRuleLines(config?: GameConfig): string[] {
  const line = Number(config?.opts?.line) === 5 ? 5 : null;
  return [
    'Take turns dropping a coin into a column. It falls to the lowest free spot.',
    line ? 'Line up 5 of your colour across, down or diagonally to win.' : 'Line up 4 (or 5) of your colour across, down or diagonally to win.',
    "Block your rivals' lines.",
    'In Jodi, partners share a colour and take turns A, B, A, B.',
    'A full board is a draw with 2 players; with 3 or 4 the longest line wins.',
    'On Play again the last player starts.',
  ];
}

export function SikkaRules({ config }: { config?: GameConfig }) {
  return (
    <ul>
      {sikkaRuleLines(config).map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ul>
  );
}
