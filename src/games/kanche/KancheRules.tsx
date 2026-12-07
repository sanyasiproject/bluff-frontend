// Kanche Jhatka rules: the short version, then sections and a worked example drawn on small trays by the shared simulator
import '../../styles/land-kanche.css';
import { useMemo } from 'react';
import type { GameConfig } from '../../types';
import { KancheTray } from './KancheTray';
import { DIR_ARROW, workedExample } from './lib';

/** the short rules, as players see them in the lobby's Help */
export function kancheRuleLines(): string[] {
  return [
    'On your turn, drop one marble on any empty edge square, then tilt the tray up, down, left or right.',
    'Every loose marble rolls until it hits a wall, a pillar or another marble.',
    'When 3 of your marbles touch side by side (4 with 2 players) they lock for good and score a point each. Locked marbles are walls for everyone.',
    'Careful: your tilt can lock other players’ marbles too, and those points go to them (a gift!).',
    'When all marbles are used, most locked marbles wins.',
  ];
}

const SECTIONS: [string, string[]][] = [
  ['Tray and pillars', ['The tray is 6 × 6, 7 × 7 or 8 × 8. With Pillars on, 4 stone pillars stand inside it; marbles stop at them.']],
  [
    'A turn',
    [
      'Place: drop one marble on any empty edge square. Tap another edge square (or Undo place) to move it before you tilt.',
      'Tilt: swipe the tray, or tap an arrow and then its ✓. Every loose marble rolls as far as it can.',
      'Lock: 3 of your colour touching side by side (4 with 2 players) lock for good, 1 point each. Locks only happen after a tilt.',
      'No empty edge square? You just tilt, and that marble is lost.',
    ],
  ],
  ['Gifts', ['If your tilt locks someone else’s marbles, the points go to them. A red GIFT chip warns you before you tilt (Tilt preview on).']],
  ['Khatra glow', ['With Khatra glow on, loose marbles that one tilt would lock glow orange at the start of each turn.']],
  ['Grow rule', ['Touch: one loose marble touching your locked group locks and joins it.', 'Pair: it takes 2 loose marbles touching your locked group together.']],
  [
    'Game end and ties',
    [
      'Everyone has the same number of marbles: one per round (Chakkar). The last round is Aakhri Chakkar.',
      'Most locked marbles wins. Ties: the bigger locked group, then more locked by yourself, then fewer lost, then the later seat.',
    ],
  ],
  ['Leaving', ['If a player leaves, their marbles turn grey: they still roll and block but never lock or score.']],
];

export function KancheRules(_props: { config?: GameConfig }) {
  const steps = useMemo(workedExample, []);
  return (
    <div className="kc-rules">
      <ul>
        {kancheRuleLines().map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {SECTIONS.map(([title, lines]) => (
        <section key={title} className="kc-rules-sec">
          <h4>{title}</h4>
          {lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </section>
      ))}
      <section className="kc-rules-sec">
        <h4>Worked example</h4>
        <p>Classic 7 × 7 tray, 2 players: Red and Blue, 4 touching lock, Touch.</p>
        <ol className="kc-example">
          {steps.map((s, k) => (
            <li key={k}>
              <div className="kc-ex-tray">
                <KancheTray
                  mini
                  size={7}
                  cells={s.cells}
                  locked={s.locked}
                  khatra={new Set(s.khatra)}
                  placed={null}
                  edges={new Set()}
                  roll={{ seq: k + 1, moves: [], locked: s.fresh }}
                  ghost={null}
                  lean={null}
                  over={false}
                  canSwipe={false}
                  onTapCell={() => undefined}
                  onLean={() => undefined}
                  onSwipe={() => undefined}
                  marks={s.placed !== null ? [s.placed] : []}
                />
                {s.dir && <b className="kc-ex-dir">{DIR_ARROW[s.dir]}</b>}
              </div>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
