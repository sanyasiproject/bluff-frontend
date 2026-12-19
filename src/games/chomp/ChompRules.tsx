// Chomp rules: four little bars (pick, the bite, poison last, poison loses), then the short lines, the lobby option and the controls
import '../../styles/land-coinrow-ui.css';
import '../../styles/land-chomp.css';
import '../../styles/land-chomp-ui.css';
import type { ReactNode } from 'react';
import { useTapAgainToPlace } from '../../lib/tapPlace';
import { ChompBar } from './ChompBar';

export const CHOMP_RULES = [
  'The bar has rows and columns of chocolate squares. The top left square is poison.',
  'On your turn, pick any square that is left. You eat it and every square to its right and below it.',
  "You can't eat the poison while other squares are left.",
  'When only the poison is left, the player to move has to eat it.',
  'Whoever eats the poison loses. Everyone else shares 1st place.',
];
const OPTIONS = ['Bar: 4 × 5, 5 × 6, 6 × 7 or 7 × 8 squares (rows × columns).'];
const CONTROLS = ['Tap a square to see the bite shaded, then tap it again or press Eat.'];
// "Tap again to place" off (the default): only Eat bites
const CONTROLS_OFF = ['Tap a square to see the bite shaded, then press Eat.'];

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

/** a still bar for the rules */
const Mini = ({ widths, shade, poisoned }: { widths: number[]; shade?: [number, number]; poisoned?: boolean }) => (
  <ChompBar mini rows={4} cols={5} widths={widths} last={null} live={false} myColor="#ff5252" poisoned={!!poisoned} shade={shade} />
);

export function ChompRules() {
  const [again] = useTapAgainToPlace();
  return (
    <div className="chp-rules">
      <div className="chp-rules-pics">
        <Pic title="1 · Pick a square" sub="the shaded ones get eaten">
          <Mini widths={[5, 5, 5, 5]} shade={[1, 2]} />
        </Pic>
        <Pic title="2 · Bite" sub="right and below are gone">
          <Mini widths={[5, 2, 2, 2]} />
        </Pic>
        <Pic title="Poison last" sub="nobody may eat it early">
          <Mini widths={[1, 0, 0, 0]} />
        </Pic>
        <Pic title="Eat it, lose" sub="the others share 1st">
          <Mini widths={[0, 0, 0, 0]} poisoned />
        </Pic>
      </div>
      <ul>
        {CHOMP_RULES.map((l) => (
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
