// Tapu rules: four little islands (step, sink, trapped, last one moving), then the short lines; lobby Help, Rules page and rules sheet
import '../../styles/land-tapu.css';
import '../../styles/land-tapu-land.css';
import '../../styles/land-tapu-fx.css';
import '../../styles/land-tapu-ui.css';
import type { CSSProperties, ReactNode } from 'react';
import { gameOpt, PARTY_COLORS, type GameConfig } from '../../types';
import { TapuBoard } from './TapuBoard';

/** the short rules; the island size follows the lobby option */
export function tapuRuleLines(config?: GameConfig): string[] {
  const raw = config?.game === 'tapu' ? Number(gameOpt<number>(config, 'size')) : NaN;
  const size = raw === 7 || raw === 8 ? raw : null;
  return [
    size ? `The island is ${size} × ${size} sand tiles. Each player has one goti.` : 'The island is 7 × 7 (or 8 × 8) sand tiles. Each player has one goti.',
    'On your turn, step your goti one square in any direction (diagonals too) onto a tile.',
    'Then sink one empty tile into the sea. The tile you just left counts.',
    "Gotis can't share a tile or cross the water.",
    "If you can't step at the start of your turn, you're out.",
    'The last one who can still move wins.',
    'With 6 or more players the island is 2 tiles bigger each way.',
  ];
}

const CONTROLS = ['Tap a tile with footprints to step.', 'Then tap any empty tile to sink it.', 'The number on each goti and card is how many tiles that player can step to now.'];

const C = [PARTY_COLORS[1], PARTY_COLORS[0]];
const ALL = Array<boolean>(9).fill(true);
const around = new Set([0, 1, 2, 3, 5, 6, 7, 8]);

function Pic({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <figure className="tp-rule-pic">
      <div aria-hidden>{children}</div>
      <figcaption>
        {title}
        <small>{sub}</small>
      </figcaption>
    </figure>
  );
}

/** the four rules as pictures, drawn with the real island */
export function TapuRulePics() {
  return (
    <div className="tp-rules-pics" style={{ '--turn-col': C[0] } as CSSProperties}>
      <Pic title="1 · Step" sub="One square, any way">
        <TapuBoard mini size={3} tiles={ALL} pieces={[4]} colors={C} steps={around} mine={0} />
      </Pic>
      <Pic title="2 · Sink" sub="Any empty tile goes under">
        <TapuBoard mini size={3} tiles={ALL.map((_, i) => i !== 2)} pieces={[3]} colors={C} sinkable={new Set([0, 1, 4, 5, 6, 7, 8])} mode="sink" trail={{ seq: 1, from: 4, to: 3, sunk: 2, color: C[0] }} />
      </Pic>
      <Pic title="Stuck? Out" sub="No tile to step to">
        <TapuBoard mini size={3} tiles={ALL.map((_, i) => i === 4)} pieces={[4]} colors={C} moves={[0]} />
      </Pic>
      <Pic title="Last one moving" sub="wins the island">
        <TapuBoard mini size={3} tiles={ALL.map((_, i) => i !== 0 && i !== 6)} pieces={[4, -1]} colors={C} champ={0} />
      </Pic>
    </div>
  );
}

export function TapuRules({ config }: { config?: GameConfig }) {
  return (
    <div className="tp-rules">
      <TapuRulePics />
      <ul>
        {tapuRuleLines(config).map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <section className="tp-rules-sec">
        <h4>Controls</h4>
        {CONTROLS.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
    </div>
  );
}
