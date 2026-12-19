// Aaina Mahal rules: three small drawings (a beam bouncing, a push, the blocked way back), then short lines; lobby Help, Rules page and rules sheet
import '../../styles/land-aaina.css';
import '../../styles/land-aaina-rules.css';
import { gameOpt, type GameConfig } from '../../types';
import { AainaRulePics } from './AainaRulePics';

/** the short rules; the rounds follow the lobby option */
export function aainaRuleLines(config?: GameConfig): string[] {
  const raw = config?.game === 'aaina' ? Number(gameOpt<number>(config, 'rounds')) : NaN;
  const rounds = Number.isFinite(raw) && raw > 0 ? raw : null;
  return [
    '🪔 Every player has a lamp just outside the palace floor. Its beam goes straight and turns at every mirror.',
    '🖼️ Murals worth 1, 2 or 3 points hang round the edge.',
    "🔄 On your turn you may flip the spare mirror first. A plain tile can't flip.",
    '➡️ Then push it into row or column 2, 4 or 6 from any side. The line moves one tile and the tile pushed out becomes the next spare.',
    "🚫 You can't push in at the far end of the line just pushed. That would undo it.",
    "✨ After every push, each beam that ends on a mural scores its points for that lamp's player. Every beam moves, so a push can score for others too.",
    rounds ? `🏆 After ${rounds} rounds (one push each per round), the most points wins.` : '🏆 After the last round (one push each per round), the most points wins.',
    '👋 A player who leaves keeps their lamp lit, but it scores no more.',
  ];
}

const CONTROLS = ['Tap a gold arrow to see where every beam would go and who would score.', 'Tap Flip to turn the spare mirror, then Push to play it.', 'Tap another arrow to change your mind.'];

export function AainaRules({ config }: { config?: GameConfig }) {
  return (
    <div className="aa-rules">
      <AainaRulePics />
      <ul>
        {aainaRuleLines(config).map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <section className="aa-rules-sec">
        <h4>Controls</h4>
        {CONTROLS.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
    </div>
  );
}
