// In-game 📘 How to play: the game's rules for this table's settings over the table; the game keeps going underneath
import '../styles/how-to-play.css';
import { PLUGGED } from '../games/registry';
import { gameInfo, isPlugged, type GameConfig } from '../types';
import { hasLearn } from '../learn';
import { LearnPage } from '../learn/LearnButton';
import { CardRules } from './CardRules';
import { Backdrop } from './Overlays';

export function HowToPlay({ config, onClose }: { config: GameConfig; onClose: () => void }) {
  // played cases, where the game has them
  if (hasLearn(config.game)) return <LearnPage kind={config.game} config={config} onClose={onClose} />;
  const info = gameInfo(config.game);
  const Rules = isPlugged(config.game) ? PLUGGED[config.game].Rules : undefined;
  return (
    <Backdrop onClose={onClose}>
      {/* the emoji on its own, so the words translate (7️⃣ starts with a digit) */}
      <h3 className="htp-title">
        <span aria-hidden>{info.emoji}</span> {`How to play ${info.name}`}
      </h3>
      <div className="rules htp-body">
        {Rules ? <Rules config={config} /> : isPlugged(config.game) ? <p className="muted small">{info.tagline}</p> : <CardRules config={config} />}
      </div>
      <button className="btn primary block htp-done" onClick={onClose}>
        Got it
      </button>
    </Backdrop>
  );
}
