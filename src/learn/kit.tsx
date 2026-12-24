// The samples' own part in each app: where the boards' styles are, the rules as text and the help of games without a sample. Not copied by tools/sync-cups-ui.sh
import { createPortal } from 'react-dom';
import { CardRules } from '../components/CardRules';
import { TutorialPage } from '../components/tutorial/TutorialPage';
import { PLUGGED } from '../games/registry';
import { isPlugged, type GameConfig, type GameKind } from '../types';

export const boardStyles: Partial<Record<GameKind, () => Promise<unknown>>> = {
  barsaat: () => Promise.all([import('../styles/land-barsaat.css'), import('../styles/land-barsaat-ui.css')]),
  hadd: () => Promise.all([import('../styles/land-hadd-board.css'), import('../styles/land-hadd-ui.css')]),
  hawa: () => Promise.all([import('../styles/land-hawa-board.css'), import('../styles/land-hawa-rules.css')]),
  jhoomar: () => import('../styles/land-jhoomar-board.css'),
};

/** the game's rules in words; with the room's settings when it is open in a room */
export function RulesText({ kind, config }: { kind: GameKind; config?: GameConfig }) {
  if (!isPlugged(kind)) return <CardRules config={config ?? ({ game: kind } as GameConfig)} />;
  const Rules = PLUGGED[kind].Rules;
  return Rules ? <Rules config={config} /> : null;
}

/** a game that has no played cases yet: its practice round or rules page */
export function OldHelp({ kind, onClose }: { kind: GameKind; onClose: () => void }) {
  return createPortal(<TutorialPage game={kind} onDone={onClose} onClose={onClose} />, document.body);
}
