// Row of Piles rules: little pile rows (the first limit, a raised limit), then the short lines, the lobby options and the controls
import '../../styles/land-coinrow-coin.css';
import '../../styles/land-coinrow-ui.css';
import '../../styles/land-stonerow.css';
import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../../lib/cards';
import { useTapAgainToPlace } from '../../lib/tapPlace';
import { coinTier } from '../coinrow/coinArt';

export const STONE_RULES = [
  'The piles stand in one row. Each pile shows how many coins it holds.',
  'On your turn, take the first piles from the left: one pile, or more up to the limit.',
  'The limit is twice the biggest take so far, so it starts at 2.',
  'Turns go round the table until every pile is taken.',
  'The most coins wins. Equal totals share the place.',
];
const OPTIONS = ['Piles: 8, 10 or 12 piles in the row.', 'Values: piles of 1 to 9 coins, or 1 to 20.'];
const CONTROLS = ['Tap the pile with the number you want: that many piles from the left light up. Then press Take or tap it again.', 'The glowing bracket under the piles shows how far you may take.'];
// "Tap again to place" off (the default): only Take takes
const CONTROLS_OFF = ['Tap the pile with the number you want: that many piles from the left light up. Then press Take.', ...CONTROLS.slice(1)];

/** a small row of piles: the first `lit` bracketed, the first `gone` already taken */
export function MiniPiles({ row, lit = 0, gone = 0 }: { row: number[]; lit?: number; gone?: number }) {
  return (
    <div className="stn-mini" aria-hidden>
      {row.map((v, i) => (
        <span key={i} className={cx('stn-mpile', i < gone && 'gone', i >= gone && i < gone + lit && 'lit')}>
          <i className={cx('stn-stack', `t-${coinTier(v, 9)}`)} style={{ '--v': v, '--step': '3px', '--pw': '22px' } as CSSProperties} />
          <b>{v}</b>
        </span>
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

export function StoneRowRules() {
  const [again] = useTapAgainToPlace();
  return (
    <div className="stn-rules">
      <div className="cnr-rules-pics">
        <Pic title="First turn: up to 2" sub="take the 5, or the 5 and the 8">
          <MiniPiles row={[5, 8, 3, 9, 6, 2]} lit={2} />
        </Pic>
        <Pic title="Took 2? Now up to 4" sub="twice the biggest take so far">
          <MiniPiles row={[5, 8, 3, 9, 6, 2]} gone={2} lit={4} />
        </Pic>
      </div>
      <ul>
        {STONE_RULES.map((l) => (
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
