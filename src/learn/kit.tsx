// The samples' own part in each app: where the boards' styles are, the rules as text and the help of games without a sample. Not copied by tools/sync-cups-ui.sh
import { createPortal } from 'react-dom';
import { CardRules } from '../components/CardRules';
import { PracticePage, TutorialPage } from '../components/tutorial/TutorialPage';
import { PLUGGED } from '../games/registry';
import { isPlugged, type GameConfig, type GameKind } from '../types';

export { hasPractice } from '../components/tutorial/TutorialPage';

export const boardStyles: Partial<Record<GameKind, () => Promise<unknown>>> = {
  barsaat: () => Promise.all([import('../styles/land-barsaat.css'), import('../styles/land-barsaat-ui.css')]),
  hadd: () => Promise.all([import('../styles/land-hadd-board.css'), import('../styles/land-hadd-ui.css')]),
  hawa: () => Promise.all([import('../styles/land-hawa-board.css'), import('../styles/land-hawa-rules.css')]),
  jhoomar: () => import('../styles/land-jhoomar-board.css'),
  khotasikka: () => Promise.all([import('../styles/land-khotasikka-parts.css'), import('../styles/land-khotasikka-rules.css'), import('../styles/land-khotasikka.css')]),
  bandar: () => Promise.all([import('../styles/land-bandar-ui.css'), import('../styles/land-bandar-yard.css'), import('../styles/land-bandar.css')]),
  mirchi: () => import('../styles/land-mirchi.css'),
  raatbazaar: () => Promise.all([import('../styles/land-raat-board.css'), import('../styles/land-raat-rules.css'), import('../styles/land-raat.css')]),
  hissa: () => import('../styles/land-hissa.css'),
  imli: () => Promise.all([import('../styles/land-imli-ui.css'), import('../styles/land-imli.css')]),
  dhoop: () => Promise.all([import('../styles/land-dhoop-ui.css'), import('../styles/land-dhoop.css')]),
  mela: () => Promise.all([import('../styles/land-mela-ui.css'), import('../styles/land-mela.css')]),
  khazana: () => Promise.all([import('../styles/land-khazana-map.css'), import('../styles/land-khazana-rules.css'), import('../styles/land-khazana-tips.css'), import('../styles/land-khazana-ui.css'), import('../styles/land-khazana.css')]),
  nim: () => Promise.all([import('../styles/land-mind.css'), import('../styles/land-mind-coins.css'), import('../styles/land-mind-games.css')]),
  wythoff: () => Promise.all([import('../styles/land-mind.css'), import('../styles/land-mind-coins.css'), import('../styles/land-mind-games.css')]),
  fibnim: () => Promise.all([import('../styles/land-mind.css'), import('../styles/land-mind-coins.css'), import('../styles/land-mind-games.css')]),
  grundy: () => Promise.all([import('../styles/land-mind.css'), import('../styles/land-mind-coins.css'), import('../styles/land-mind-games.css')]),
  staircase: () => Promise.all([import('../styles/land-mind.css'), import('../styles/land-mind-coins.css'), import('../styles/land-mind-games.css')]),
  coinrow: () => Promise.all([import('../styles/land-coinrow-coin.css'), import('../styles/land-coinrow-ui.css'), import('../styles/land-coinrow.css')]),
  stonerow: () => Promise.all([import('../styles/land-coinrow-coin.css'), import('../styles/land-coinrow-ui.css'), import('../styles/land-stonerow.css')]),
  chomp: () => Promise.all([import('../styles/land-coinrow-ui.css'), import('../styles/land-chomp-ui.css'), import('../styles/land-chomp.css')]),
  domineering: () => Promise.all([import('../styles/land-coinrow-ui.css'), import('../styles/land-domineering-ui.css'), import('../styles/land-domineering.css')]),
  rasta: () => Promise.all([import('../styles/land-rasta-court.css'), import('../styles/land-rasta-rules.css'), import('../styles/land-rasta.css')]),
};

/** the game's rules in words; with the room's settings when it is open in a room */
export function RulesText({ kind, config }: { kind: GameKind; config?: GameConfig }) {
  if (!isPlugged(kind)) return <CardRules config={config ?? ({ game: kind } as GameConfig)} />;
  const Rules = PLUGGED[kind].Rules;
  return Rules ? <Rules config={config} /> : null;
}

/** the game's 1-minute practice round, opened from the sample's page */
export function Practice({ kind, onClose }: { kind: GameKind; onClose: () => void }) {
  return createPortal(<PracticePage game={kind} onDone={onClose} onClose={onClose} />, document.body);
}

/** a game that has no played cases yet: its practice round or rules page */
export function OldHelp({ kind, onClose }: { kind: GameKind; onClose: () => void }) {
  return createPortal(<TutorialPage game={kind} onDone={onClose} onClose={onClose} />, document.body);
}
