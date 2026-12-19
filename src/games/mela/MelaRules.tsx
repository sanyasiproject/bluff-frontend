// Mela Maidan rules for the lobby's Help, the Rules page and the in-game How to play; the table's rule when it is known
import '../../styles/land-mela.css';
import { gameOpt, type GameConfig, type MelaRule } from '../../types';
import { MelaRulesBody } from './rulesBody';

const RULES: readonly string[] = ['snort', 'col', 'ekrang'];

export function MelaRules({ config }: { config?: GameConfig }) {
  const raw = config?.game === 'mela' ? String(gameOpt<string>(config, 'rule')) : '';
  return <MelaRulesBody rule={RULES.includes(raw) ? (raw as MelaRule) : undefined} />;
}
