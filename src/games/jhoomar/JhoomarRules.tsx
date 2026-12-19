// Jhoomar rules: five little chandeliers, then short sections; lobby Help, Rules page and the in-game rules sheet
import '../../styles/land-jhoomar-board.css';
import type { GameConfig } from '../../types';
import { JhoomarRulesBody } from './rulesBody';

export function JhoomarRules(_props: { config?: GameConfig }) {
  return <JhoomarRulesBody />;
}
