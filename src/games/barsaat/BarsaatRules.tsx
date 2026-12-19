// Barsaat rules for the lobby Help, the Rules page and the in-game How to play: the mode picked in the lobby comes first
import '../../styles/land-barsaat.css';
import '../../styles/land-barsaat-rules.css';
import { gameOpt, type BarsaatMode, type GameConfig } from '../../types';
import { BarsaatRulesBody } from './rulesBody';

export function BarsaatRules({ config }: { config?: GameConfig }) {
  const mode = config?.game === 'barsaat' ? gameOpt<BarsaatMode>(config, 'mode') : undefined;
  return <BarsaatRulesBody first={mode === 'baandh' ? 'baandh' : 'nadi'} />;
}
