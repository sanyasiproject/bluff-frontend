// Khazana rules: five little maps, then short sections; lobby Help, Rules page and the in-game rules sheet
import '../../styles/land-khazana-map.css';
import '../../styles/land-khazana-rules.css';
import type { GameConfig } from '../../types';
import { KhazanaRulesBody } from './rulesBody';

export function KhazanaRules(_props: { config?: GameConfig }) {
  return <KhazanaRulesBody />;
}
