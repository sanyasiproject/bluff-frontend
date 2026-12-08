// Navakankari rules for the lobby's Help, the Rules page and the rules sheet: drawn steps first (loaded lazily), then short lines
import { lazy, Suspense } from 'react';
import type { GameConfig } from '../../types';

const NavaHowTo = lazy(() => import('./NavaHowTo').then((m) => ({ default: m.NavaHowTo })));

export function navaRuleLines(config?: GameConfig): string[] {
  const flying = config?.opts?.flying;
  const two = Number(config?.opts?.doubleMill) === 2;
  return [
    'Place your 9 gotis one at a time on the empty points.',
    "Three of yours in a straight line is a line of three: take one of your rival's gotis (not one in a line, unless all of theirs are).",
    two ? 'Two lines with one move take two gotis.' : 'Two lines with one move still take one goti.',
    'Once all are placed, slide a goti along a line to the next empty point.',
    flying === false ? 'Flying is off: you always slide to a next point.' : 'With only 3 left you may fly to any empty point (if Flying is on).',
    'Bring your rival down to 2 gotis or leave them no move to win.',
    '50 moves with nothing taken, or the same position three times, is a draw.',
    'Tap a glowing point to place. To move, tap a glowing goti, then where it goes (or drag it).',
    'After a line of three, tap a red wobbling goti to take it.',
  ];
}

export function NavaRules({ config }: { config?: GameConfig }) {
  return (
    <div className="nv-rules-wrap">
      <Suspense fallback={<div className="nv-howto-wait" />}>
        <NavaHowTo flying={config?.opts?.flying !== false} />
      </Suspense>
      <ul className="nv-rules">
        {navaRuleLines(config).map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}
