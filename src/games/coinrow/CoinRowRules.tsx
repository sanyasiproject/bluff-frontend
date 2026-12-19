// Coins in a Row rules: two little rows (take an end, take two), then the short lines, the lobby options and the controls
import '../../styles/land-coinrow-coin.css';
import '../../styles/land-coinrow-ui.css';
import type { ReactNode } from 'react';
import { cx } from '../../lib/cards';
import { useTapAgainToPlace } from '../../lib/tapPlace';
import { gameOpt, type GameConfig } from '../../types';
import { Coin } from './coinArt';

const ROW = [4, 9, 2, 7, 3, 8];

/** the short rules; the room's own choices when the lobby has them */
export function coinRowRuleLines(config?: GameConfig): string[] {
  const mine = config?.game === 'coinrow';
  const two = mine && Number(gameOpt<number>(config, 'take')) === 2;
  return [
    'The coins lie in one long row. Each coin shows its value.',
    two ? 'On your turn, take 1 or 2 coins from the left end or the right end.' : 'On your turn, take one coin from the left end or the right end.',
    'Turns go round the table until the row is empty.',
    'The biggest total wins. Equal totals share the place.',
  ];
}

const OPTIONS = ['Coins: 10, 14 or 18 coins in the row.', 'Take: 1 coin a turn, or 1 or 2 coins from one end.', 'Values: coins worth 1 to 9, or 1 to 20.'];
const CONTROLS = ['Tap a glowing end coin, then tap it again or press Take.', 'With 1 or 2: tap the next coin too, or switch between 1 coin and 2 coins.', 'Your total is the big number on your card.'];
// "Tap again to place" off (the default): only Take takes
const CONTROLS_OFF = ['Tap a glowing end coin, then press Take.', ...CONTROLS.slice(1)];

/** a small row of coins: some lit (can take), some gone */
export function MiniRow({ row, lit = [], gone = [], max = 9 }: { row: number[]; lit?: number[]; gone?: number[]; max?: number }) {
  return (
    <div className="cnr-mini" aria-hidden>
      {row.map((v, i) => (
        <Coin key={i} value={v} max={max} className={cx(lit.includes(i) && 'on', gone.includes(i) && 'gone')} />
      ))}
    </div>
  );
}

function Pic({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <figure className="cnr-rule-pic">
      {children}
      <figcaption>
        {title}
        <small>{sub}</small>
      </figcaption>
    </figure>
  );
}

export function CoinRowRules({ config }: { config?: GameConfig }) {
  const [again] = useTapAgainToPlace();
  return (
    <div className="cnr-rules">
      <div className="cnr-rules-pics">
        <Pic title="Take an end" sub="the 4 on the left or the 8 on the right">
          <MiniRow row={ROW} lit={[0, 5]} />
        </Pic>
        <Pic title="1 or 2 (lobby option)" sub="2 from the right: 3 + 8 = 11">
          <MiniRow row={ROW} lit={[4, 5]} />
        </Pic>
        <Pic title="Biggest total wins" sub="9 is open now for the next player">
          <MiniRow row={ROW} gone={[0]} lit={[1]} />
        </Pic>
      </div>
      <ul>
        {coinRowRuleLines(config).map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <section className="cnr-sec">
        <h4>Lobby options</h4>
        {OPTIONS.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
      <section className="cnr-sec">
        <h4>Controls</h4>
        {(again ? CONTROLS : CONTROLS_OFF).map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
    </div>
  );
}
