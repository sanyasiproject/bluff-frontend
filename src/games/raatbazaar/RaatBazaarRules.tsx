// Raat Bazaar rules: four little markets, then short sections; lobby Help, Rules page and the in-game rules sheet
import '../../styles/land-raat-board.css';
import '../../styles/land-raat-rules.css';
import type { GameConfig } from '../../types';
import { RaatRulesBody } from './rulesBody';

export function RaatBazaarRules(_props: { config?: GameConfig }) {
  return <RaatRulesBody />;
}
