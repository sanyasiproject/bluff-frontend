// Ank Nishana rules: short lines for the lobby's Help, and the rules sheet with small chalk pictures and a worked example
import '../../styles/land-ank.css';
import { gameOpt, type GameConfig } from '../../types';
import { Bullseye, StepTiles } from './AnkArt';

export function ankRuleLines(config?: GameConfig): string[] {
  const mine = config?.game === 'ank' ? config : null;
  const time = mine ? Number(gameOpt(mine, 'time')) : NaN;
  const large = mine ? String(gameOpt(mine, 'large')) : 'mix';
  const bigLine = large === '1' ? 'Each round has 1 big number (25, 50, 75 or 100) and 5 small ones.' : large === '2' ? 'Each round has 2 big numbers (25, 50, 75 or 100) and 4 small ones.' : 'Each round has 1 or 2 big numbers (25, 50, 75 or 100); the rest are 1 to 10.';
  return [
    'Everyone gets the same 6 numbers and a target.',
    bigLine,
    'Use + − × ÷ to get as close as you can; each number once, whole numbers only, never below zero.',
    Number.isFinite(time) && time > 0 ? `Lock your answer before the ${time} seconds run out.` : 'Lock your answer before time runs out.',
    'Exact: 10 points (+1 for the first exact), within 5: 7, within 10: 5.',
    'After 5 rounds the most points wins; ties go to more exact answers, then the faster total time.',
    'Tap a number, a sign, then a number: the result becomes a new tile. Undo and Clear fix mistakes.',
    'Lock answer gives your last result; hold a tile to give that number instead.',
  ];
}

const EX_NUMS = [75, 50, 2, 3, 8, 7];

export function AnkRules({ config }: { config?: GameConfig }) {
  const lines = ankRuleLines(config);
  return (
    <div className="ak-rules">
      <section className="ak-rl">
        <div className="ak-rl-pic ak-rl-slate">
          <span className="ak-rl-tgt">
            <small>Target</small>
            <b data-no-translate>812</b>
          </span>
          <span className="ak-rl-tiles" data-no-translate>
            {EX_NUMS.map((n) => (
              <i key={n} className={n >= 25 ? 'big' : ''}>
                {n}
              </i>
            ))}
          </span>
        </div>
        <p>
          <b>Same numbers for everyone</b>
          <span>Everyone gets the same 6 numbers and a target. All of you play at once.</span>
        </p>
      </section>
      <section className="ak-rl">
        <div className="ak-rl-pic ak-rl-slate ak-rl-work">
          <StepTiles a={50} sign="+" b={8} r={58} />
          <StepTiles a={2} sign="×" b={7} r={14} />
          <StepTiles a={58} am sign="×" b={14} bm r={812} hit />
        </div>
        <p>
          <b>Worked example</b>
          <span>Tap a number, a sign, a number. The answer becomes a new tile you can use again. 58 × 14 hits 812!</span>
        </p>
      </section>
      <section className="ak-rl">
        <div className="ak-rl-pic ak-rl-eye">
          <Bullseye size={96} />
        </div>
        <div className="ak-rl-score">
          <b>Points each round</b>
          <span className="ak-rl-row">
            <i className="ak-badge b-exact">10</i>
            <small>Exact</small>
          </span>
          <span className="ak-rl-row">
            <i className="ak-badge b-near">7</i>
            <small>Within 5</small>
          </span>
          <span className="ak-rl-row">
            <i className="ak-badge b-close">5</i>
            <small>Within 10</small>
          </span>
          <span className="ak-rl-row">
            <i className="ak-badge b-exact first">+1</i>
            <small>First exact</small>
          </span>
        </div>
      </section>
      <section className="ak-rl">
        <div className="ak-rl-pic ak-rl-slate ak-rl-lockpic">
          <span className="ak-rl-stick" aria-hidden>
            <i />
          </span>
          <span className="ak-rl-lockbtn">🔒 Lock answer</span>
        </div>
        <p>
          <b>Lock in time</b>
          <span>Lock before the chalk runs out. Lock gives your last result; hold a tile to give that number instead.</span>
        </p>
      </section>
      <ul className="ak-rl-lines">
        {[lines[1], lines[2], lines[5]].map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}
