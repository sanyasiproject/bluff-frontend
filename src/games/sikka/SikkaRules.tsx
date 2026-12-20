// Sikka Line rules: four small pictured steps, then the short lines, for the lobby's Help, the Rules page and the rules sheet
import { PARTY_COLORS, type GameConfig } from '../../types';
import { MiniStand } from './SikkaArt';

export function sikkaRuleLines(config?: GameConfig): string[] {
  const line = Number(config?.opts?.line) === 5 ? 5 : null;
  return [
    'Take turns dropping a coin into a column. It falls to the lowest free spot.',
    line ? 'Line up 5 of your colour across, down or diagonally to win.' : 'Line up 4 (or 5) of your colour across, down or diagonally to win.',
    "Block your rivals' lines.",
    'In Jodi, partners share a colour and take turns A, B, A, B.',
    'A full board is a draw with 2 players; with 3 or more the longest line wins.',
    'On Play again the last player starts.',
    'Tap a column to drop. Press and slide to pick, lift to drop.',
  ];
}

const E = -1;
// 5 × 4 pictures, top row first: 0 is your colour, 1 a rival's
const DROP = [E, E, E, E, E, E, E, E, E, E, E, E, 0, E, E, 1, 0, 1, 0, E];
const LINE = [E, E, E, 0, E, E, E, 0, 1, E, E, 0, 1, 0, E, 0, 1, 0, 1, 1];
const BLOCK = [E, E, E, E, E, E, E, E, E, E, 0, E, E, E, E, 1, 1, 1, 0, E];
const JODI = [E, E, E, E, E, E, E, E, E, E, E, E, 0, 1, E, E, 0, 1, 0, 1];

/** the four pictured steps */
export function SikkaRulePics({ line = 4 }: { line?: number }) {
  const pics = [
    { text: 'Pick a column: the coin drops to the lowest free hole', cells: DROP, ghost: { col: 2, color: 0, to: 7 }, rings: [[7, 'land']] as [number, 'land'][] },
    { text: `Line up ${line} across, down or diagonally`, cells: LINE, win: [15, 11, 7, 3] },
    { text: "Block a rival's line before it's made", cells: BLOCK, rings: [[18, 'block']] as [number, 'block'][] },
    { text: 'Jodi: partners share a colour, turns go A, B, A, B', cells: JODI, tags: [[12, 'A'], [16, 'B'], [18, 'A']] as [number, string][] },
  ];
  return (
    <ol className="sk-rule-pics">
      {pics.map((p, i) => (
        <li key={i} className="sk-rule-pic">
          <span className="sk-rule-step" aria-hidden>
            {i + 1}
          </span>
          <MiniStand id={`skr${i}`} cols={5} rows={4} cells={p.cells} palette={PARTY_COLORS} win={p.win} rings={p.rings} ghost={p.ghost} tags={p.tags} label={p.text} />
          <b>{p.text}</b>
        </li>
      ))}
    </ol>
  );
}

export function SikkaRules({ config }: { config?: GameConfig }) {
  return (
    <div className="sk-rules">
      <SikkaRulePics line={Number(config?.opts?.line) === 5 ? 5 : 4} />
      <ul>
        {sikkaRuleLines(config).map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}
