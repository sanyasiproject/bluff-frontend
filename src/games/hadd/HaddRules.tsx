// Hadd rules: six little fields, then short sections; lobby Help, Rules page and the in-game rules sheet
import '../../styles/land-hadd-board.css';
import '../../styles/land-hadd-ui.css';
import type { GameConfig } from '../../types';
import { HaddRulesBody } from './rulesBody';

export function HaddRules(_props: { config?: GameConfig }) {
  return <HaddRulesBody />;
}
