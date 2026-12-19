// Mirchi Maidan rules: four little fields, then short sections; lobby Help, Rules page and the in-game rules sheet
import '../../styles/land-mirchi.css';
import type { GameConfig } from '../../types';
import { MirchiRulesBody } from './rulesBody';

export function MirchiRules(_props: { config?: GameConfig }) {
  return <MirchiRulesBody />;
}
