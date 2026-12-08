import '../../styles/tutorial.css';
import { gameName } from '../../lib/tutorial';
import { gameInfo, isPlugged, type GameKind } from '../../types';
import { Backdrop } from '../Overlays';
import { listedGames, useSettings } from '../../lib/settings';

/** lobby: the first time someone plays this game, the practice lesson is offered once */
export function LessonOffer({ game, onPractice, onSkip }: { game: GameKind; onPractice: () => void; onSkip: () => void }) {
  // registry games other than Ludo have a rules sheet, not a practice game
  const sheetOnly = isPlugged(game) && game !== 'ludo';
  return (
    <Backdrop center onClose={onSkip} panel="tut-offer-modal">
      <div className="confirm-box tut-offer">
        <span className="tut-offer-emoji" aria-hidden>
          {gameInfo(game).emoji}
        </span>
        <h3>First time playing {gameName(game)}?</h3>
        <p className="muted">{`${game === 'ludo' ? 'Learn it in 1 minute: a short walk round the board.' : sheetOnly ? 'The rules in 30 seconds.' : 'Learn it in 1 minute with a practice game against Raju 🤖.'} You can open it again any time from 📘 How to play.`}</p>
        <div className="confirm-actions">
          <button className="btn ghost" onClick={onSkip}>
            Skip
          </button>
          <button className="btn primary" onClick={onPractice}>
            {sheetOnly ? 'Show the rules' : 'Practice now'}
          </button>
        </div>
      </div>
    </Backdrop>
  );
}

/** Home: pick which lesson to open; every listed game, the card games and Ludo (practice rounds) first */
export function LessonChooser({ onPick, onClose }: { onPick: (game: GameKind) => void; onClose: () => void }) {
  const settings = useSettings();
  // Rang has no lesson or rules sheet yet
  const games = listedGames(settings).filter((g) => g.kind !== 'rang');
  const first: GameKind[] = ['bluff', 'crazy7', 'ludo'];
  const ordered = [...first.flatMap((k) => games.filter((g) => g.kind === k)), ...games.filter((g) => !first.includes(g.kind))];
  return (
    <Backdrop onClose={onClose}>
      <h3>📘 How to play</h3>
      <p className="muted small">Pick a game: a 1-minute practice round, or its rules in 30 seconds.</p>
      <div className="tut-choices">
        {ordered.map((g) => (
          <button key={g.kind} className="option" onClick={() => onPick(g.kind)}>
            <b>{`${g.emoji} ${g.name}`}</b>
            <span>{g.tagline}</span>
          </button>
        ))}
      </div>
      <button className="btn ghost block" onClick={onClose}>
        Close
      </button>
    </Backdrop>
  );
}
