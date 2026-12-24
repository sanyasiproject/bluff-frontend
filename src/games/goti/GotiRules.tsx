// Goti Kood rules: short steps, each with a small drawn board, then the style details; for the lobby's Help and the rules sheet
import '../../styles/land-goti-rules.css';
import { GOTI_STYLES, type GameConfig, type GotiStyle } from '../../types';
import { MiniBoard, type MiniBoardProps } from './GotiRulesArt';
import { STYLE_NAMES } from './lib';

export function gotiRuleLines(): string[] {
  return [
    'Move your gotis diagonally forward on the dark squares.',
    "Jump over a rival's goti to capture it, and keep jumping if you can.",
    'Reach the far side to crown a king.',
    'Classic: kings step one square. Russian and International: kings fly along diagonals and men also capture backward.',
    'International: take the most pieces you can.',
    "You lose when you can't move.",
    'Draw by agreement, the same position three times, or 40 moves each with only kings moving and no capture (International: 25).',
    'White moves first.',
  ];
}

/** the style in play from the room's options */
export const gotiStyleOf = (config?: GameConfig): GotiStyle | null => {
  const s = config?.opts?.style;
  return GOTI_STYLES.includes(s as GotiStyle) ? (s as GotiStyle) : null;
};

/** each step: a title, one short line and its drawing */
const STEPS: { title: string; text: string; board: MiniBoardProps; force?: boolean }[] = [
  {
    title: '1 · Move',
    text: 'Slide a goti one square diagonally forward, dark squares only.',
    board: { cols: 4, rows: 3, label: 'A goti steps forward', pieces: [{ at: [2, 1], side: 'w', mark: 'go' }], dots: [[1, 0], [1, 2]], arrows: [{ from: [2, 1], to: [1, 0], tone: 'go' }, { from: [2, 1], to: [1, 2], tone: 'go' }] },
  },
  {
    title: '2 · Jump to take',
    text: 'Hop over a rival goti onto the empty square behind it. It’s yours.',
    board: { cols: 4, rows: 3, label: 'A jump takes a goti', pieces: [{ at: [2, 1], side: 'w', mark: 'cap' }, { at: [1, 2], side: 'b', mark: 'prey' }], arrows: [{ from: [2, 1], to: [0, 3], jump: true, tone: 'cap' }] },
  },
  {
    title: '3 · Keep jumping',
    text: 'Can you jump again from where you land? Go on. The whole chain is one move.',
    board: {
      cols: 5,
      rows: 5,
      label: 'Two jumps in one move',
      pieces: [{ at: [4, 1], side: 'w', mark: 'cap' }, { at: [3, 2], side: 'b', mark: 'prey' }, { at: [1, 2], side: 'b', mark: 'prey' }],
      arrows: [{ from: [4, 1], to: [2, 3], jump: true, tone: 'cap', n: 1 }, { from: [2, 3], to: [0, 1], jump: true, tone: 'cap', n: 2 }],
    },
  },
  {
    title: '4 · Crown a king',
    text: 'Reach the far row and your goti becomes a king 👑. Kings move backward too.',
    board: { cols: 4, rows: 3, label: 'A goti is crowned on the far row', farRow: true, pieces: [{ at: [1, 2], side: 'w', mark: 'faded' }, { at: [0, 1], side: 'w', king: true }], arrows: [{ from: [1, 2], to: [0, 1], tone: 'go' }] },
  },
  {
    title: '5 · Must capture',
    text: 'With Must capture on, a jump has to be taken. Orange gotis show who can.',
    force: true,
    board: {
      cols: 4,
      rows: 3,
      label: 'A capture must be taken',
      pieces: [{ at: [2, 1], side: 'w', mark: 'cap' }, { at: [1, 2], side: 'b', mark: 'prey' }],
      arrows: [{ from: [2, 1], to: [0, 3], jump: true, tone: 'cap' }, { from: [2, 1], to: [1, 0], tone: 'no' }],
    },
  },
  {
    title: '6 · Win',
    text: 'Take all their gotis, or leave them with no move.',
    board: { cols: 3, rows: 3, label: 'Black has no move left', pieces: [{ at: [0, 1], side: 'b', mark: 'stuck' }, { at: [1, 0], side: 'w' }, { at: [1, 2], side: 'w' }, { at: [2, 1], side: 'w' }] },
  },
];

export function GotiRules({ config }: { config?: GameConfig }) {
  const style = gotiStyleOf(config);
  const force = config?.opts?.force;
  const lines = gotiRuleLines();
  return (
    <div className="gt-rules">
      {style && <p className="gt-rules-style">{`Style in play: ${STYLE_NAMES[style]}`}</p>}
      {force === false && <p className="gt-rules-style">Must capture: No</p>}
      <ol className="gt-rule-steps">
        {STEPS.filter((s) => !(s.force && force === false)).map((s) => (
          <li key={s.title} className="gt-rule-step">
            <MiniBoard {...s.board} />
            <span>
              <b>{s.title}</b>
              <small>{s.text}</small>
            </span>
          </li>
        ))}
      </ol>
      <ul className="gt-rule-more">
        {[lines[7], lines[3], lines[4], lines[6]].map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}
