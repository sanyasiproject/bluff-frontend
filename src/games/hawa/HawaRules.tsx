// Hawa Ka Rukh rules: four little strips, then short sections; lobby Help, Rules page and the in-game rules sheet
import '../../styles/land-hawa-board.css';
import '../../styles/land-hawa-rules.css';
import type { GameConfig } from '../../types';
import { HawaRulesBody } from './rulesBody';

export function HawaRules(_props: { config?: GameConfig }) {
  return <HawaRulesBody />;
}
