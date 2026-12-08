// Bingo rules: four illustrated steps, then the fine print; for the lobby's Help, the Rules page and the rules sheet
import '../../styles/land-bingo-rules.css';
import type { ReactNode } from 'react';
import type { GameConfig } from '../../types';
import { ArtArrange, ArtCall, ArtEvery, ArtLines } from './BingoRulesArt';

export function bingoRuleLines(config?: GameConfig): string[] {
  const setup = Number(config?.opts?.setup);
  return [
    'Arrange the numbers 1 to 25 on your grid. Nobody else can see it.',
    [30, 60, 90].includes(setup) ? `You get ${setup} seconds to arrange it.` : 'You get a minute or so to arrange it.',
    'Tap a cell to put the next number there, tap it again to take it back, or use Auto-fill.',
    'Then take turns calling a number: on your turn, tap any number on your grid that is not crossed.',
    'Every called number is crossed on every grid.',
    'Each full row, column or diagonal lights a letter of B-I-N-G-O.',
    'The first to light all 5 wins.',
    'If two get BINGO on the same call, the caller wins, else the next one after the caller.',
  ];
}

const STEPS: [ReactNode, string, string][] = [
  [<ArtArrange key="a" />, 'Arrange 1 to 25 on your grid', 'Tap a cell for the next number, tap again to take it back, or Auto-fill. Nobody else sees your grid.'],
  [<ArtCall key="c" />, 'Take turns calling a number', 'On your turn, tap any number on your grid that is not crossed yet.'],
  [<ArtEvery key="e" />, 'Called numbers mark every grid', "The same number is crossed on everyone's grid, wherever they put it."],
  [<ArtLines key="l" />, '5 lines lights B-I-N-G-O and wins', 'Each full row, column or diagonal lights one letter. Light all 5 first to win.'],
];

export function BingoRules({ config }: { config?: GameConfig }) {
  const setup = Number(config?.opts?.setup);
  return (
    <div className="bg-rules">
      <ol className="bg-rule-steps">
        {STEPS.map(([art, title, body], i) => (
          <li key={title} className="bg-rule-step">
            <span className="bg-rule-no" aria-hidden>
              {i + 1}
            </span>
            {art}
            <b>{title}</b>
            <p>{body}</p>
          </li>
        ))}
      </ol>
      <ul className="bg-rule-more">
        <li>{[30, 60, 90].includes(setup) ? `You get ${setup} seconds to arrange it.` : 'You get a minute or so to arrange it.'}</li>
        <li>Each turn has a timer. If it runs out, a number is called for you.</li>
        <li>If two get BINGO on the same call, the caller wins, else the next one after the caller.</li>
      </ul>
    </div>
  );
}
