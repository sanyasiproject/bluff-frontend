// Dhoop Chhaon rules: a little evening park, the rules, the controls; lobby Help, Rules page and the in-game How to play
import '../../styles/land-dhoop.css';
import type { GameConfig } from '../../types';
import { DhoopRulesBody } from './rulesBody';

export function DhoopRules(_props: { config?: GameConfig }) {
  return <DhoopRulesBody />;
}
