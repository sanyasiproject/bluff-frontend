// Khota Sikka rules: four little pictures, then short sections; lobby Help, Rules page and the in-game rules sheet
import '../../styles/land-khotasikka-parts.css';
import '../../styles/land-khotasikka-rules.css';
import { gameOpt, type GameConfig } from '../../types';
import { KhotaRulesBody } from './rulesBody';

export function KhotaSikkaRules({ config }: { config?: GameConfig }) {
  return <KhotaRulesBody expert={config && config.game === 'khotasikka' ? gameOpt<string>(config, 'expert') : undefined} />;
}
