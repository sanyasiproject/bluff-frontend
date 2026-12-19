// Bandar Aaya! rules: four little courtyards, then short sections; lobby Help, Rules page and the in-game rules sheet
import '../../styles/land-bandar-yard.css';
import '../../styles/land-bandar-ui.css';
import type { GameConfig } from '../../types';
import { BandarRulesBody } from './rulesBody';

export function BandarRules(_props: { config?: GameConfig }) {
  return <BandarRulesBody />;
}
