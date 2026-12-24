// the app itself: styles, sound and voice unlock, Hindi, React (main.tsx starts it here or inside the sideways shell)
import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Arrive } from './handoff/Arrive';
import { unlockAudio } from './lib/sounds';
import { unlockSpeech } from './lib/speech';
import { startI18n } from './lib/i18n/dom';
import { autoFullscreen } from './lib/orientation';
import { startTurnedScroll } from './lib/turnedScroll';
import { countNewBuild } from './usage/newBuild';

for (const type of ['click', 'touchend'] as const) {
  window.addEventListener(type, unlockSpeech, { once: true, capture: true });
}
// kept on: phones can suspend audio in the background, and the next tap resumes it
window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });

// phones: hide the status bar like a game, from the first tap
autoFullscreen();
// lists scroll with a finger while the shell has the game turned
startTurnedScroll();

// Hindi, when chosen, is applied over the rendered page
startI18n();
countNewBuild('wide');

// dev only: ?art=1 / ?ogCard / ?ludoPreview / ?chessPreview / ?carromPreview / ?bombPreview / ?seaPreview / ?gomokuPreview / ?sikkaPreview / ?bingoPreview / ?tapuPreview / ?sprintPreview / ?gotiPreview / ?navaPreview / ?rastaPreview / ?ankPreview / ?ultimatePreview / ?wordhuntPreview / ?snakesPreview / ?rmcsPreview / ?homePreview / ?lobbyPreview / ?cupsPreview / ?looksPreview / ?supportPreview show screens on fake data (no server); dropped from production builds
const q = new URLSearchParams(location.search);
const LudoPreview = !import.meta.env.DEV
  ? null
  : q.has('art')
    ? lazy(() => import('./art/ArtGallery').then((m) => ({ default: m.ArtGallery })))
    : q.has('ogCard')
    ? lazy(() => import('./art/OgCard').then((m) => ({ default: m.OgCard })))
    : q.has('ludoPreview')
    ? lazy(() => import('./games/ludo/preview').then((m) => ({ default: m.LudoPreview })))
    : q.has('learnPreview')
    ? lazy(() => import('./learn/preview').then((m) => ({ default: m.LearnPreview })))
    : q.has('snakesPreview')
    ? lazy(() => import('./games/snakes/preview').then((m) => ({ default: m.SnakesPreview })))
    : q.has('dartsPreview')
    ? lazy(() => import('./games/darts/preview').then((m) => ({ default: m.DartsPreview })))
    : q.has('colorwarPreview')
    ? lazy(() => import('./games/colorwar/preview').then((m) => ({ default: m.ColorWarPreview })))
    : q.has('dotsPreview')
    ? lazy(() => import('./games/dots/preview').then((m) => ({ default: m.DotsPreview })))
    : q.has('fruitPreview')
    ? lazy(() => import('./games/fruit/preview').then((m) => ({ default: m.FruitPreview })))
    : q.has('spikesPreview')
    ? lazy(() => import('./games/spikes/preview').then((m) => ({ default: m.SpikesPreview })))
    : q.has('chessPreview')
    ? lazy(() => import('./games/chess/preview').then((m) => ({ default: m.ChessPreview })))
    : q.has('carromPreview')
    ? lazy(() => import('./games/carrom/preview').then((m) => ({ default: m.CarromPreview })))
    : q.has('bombPreview')
    ? lazy(() => import('./games/bomb/preview').then((m) => ({ default: m.BombPreview })))
    : q.has('seaPreview')
    ? lazy(() => import('./games/seabattle/preview').then((m) => ({ default: m.SeaPreview })))
    : q.has('gomokuPreview')
    ? lazy(() => import('./games/gomoku/preview').then((m) => ({ default: m.GomokuPreview })))
    : q.has('nimPreview')
    ? lazy(() => import('./games/nim/preview').then((m) => ({ default: m.NimPreview })))
    : q.has('wythoffPreview')
    ? lazy(() => import('./games/wythoff/preview').then((m) => ({ default: m.WythoffPreview })))
    : q.has('fibnimPreview')
    ? lazy(() => import('./games/fibnim/preview').then((m) => ({ default: m.FibNimPreview })))
    : q.has('grundyPreview')
    ? lazy(() => import('./games/grundy/preview').then((m) => ({ default: m.GrundyPreview })))
    : q.has('staircasePreview')
    ? lazy(() => import('./games/staircase/preview').then((m) => ({ default: m.StaircasePreview })))
    : q.has('coinrowPreview')
    ? lazy(() => import('./games/coinrow/preview').then((m) => ({ default: m.CoinRowPreview })))
    : q.has('stonerowPreview')
    ? lazy(() => import('./games/stonerow/preview').then((m) => ({ default: m.StoneRowPreview })))
    : q.has('chompPreview')
    ? lazy(() => import('./games/chomp/preview').then((m) => ({ default: m.ChompPreview })))
    : q.has('domineeringPreview')
    ? lazy(() => import('./games/domineering/preview').then((m) => ({ default: m.DomineeringPreview })))
    : q.has('aainaPreview')
    ? lazy(() => import('./games/aaina/preview').then((m) => ({ default: m.AainaPreview })))
    : q.has('khazanaPreview')
    ? lazy(() => import('./games/khazana/preview').then((m) => ({ default: m.KhazanaPreview })))
    : q.has('sikkaPreview')
    ? lazy(() => import('./games/sikka/preview').then((m) => ({ default: m.SikkaPreview })))
    : q.has('bingoPreview')
    ? lazy(() => import('./games/bingo/preview').then((m) => ({ default: m.BingoPreview })))
    : q.has('tapuPreview')
    ? lazy(() => import('./games/tapu/preview').then((m) => ({ default: m.TapuPreview })))
    : q.has('sprintPreview')
    ? lazy(() => import('./games/sprint/preview').then((m) => ({ default: m.SprintPreview })))
    : q.has('gotiPreview')
    ? lazy(() => import('./games/goti/preview').then((m) => ({ default: m.GotiPreview })))
    : q.has('navaPreview')
    ? lazy(() => import('./games/nava/preview').then((m) => ({ default: m.NavaPreview })))
    : q.has('rastaPreview')
    ? lazy(() => import('./games/rasta/preview').then((m) => ({ default: m.RastaPreview })))
    : q.has('ankPreview')
    ? lazy(() => import('./games/ank/preview').then((m) => ({ default: m.AnkPreview })))
    : q.has('ultimatePreview')
    ? lazy(() => import('./games/uttt/preview').then((m) => ({ default: m.UtttPreview })))
    : q.has('wordhuntPreview')
    ? lazy(() => import('./games/wordhunt/preview').then((m) => ({ default: m.WordHuntPreview })))
    : q.has('rmcsPreview')
    ? lazy(() => import('./games/rmcs/preview').then((m) => ({ default: m.RmcsPreview })))
    : q.has('homePreview')
      ? lazy(() => import('./games/devPreviews').then((m) => ({ default: m.HomePreview })))
      : q.has('lobbyPreview')
        ? lazy(() => import('./games/devPreviews').then((m) => ({ default: m.LobbyPreview })))
        : q.has('cupsPreview')
          ? lazy(() => import('./cups/Preview').then((m) => ({ default: m.CupsPreview })))
          : q.has('looksPreview')
            ? lazy(() => import('./components/LooksPreview').then((m) => ({ default: m.LooksPreview })))
            : q.has('supportPreview')
              ? lazy(() => import('./components/SupportPreview').then((m) => ({ default: m.SupportPreview })))
              : null;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary where="app">
      {LudoPreview ? (
        <Suspense fallback={null}>
          <LudoPreview />
        </Suspense>
      ) : (
        <Arrive>
          <App />
        </Arrive>
      )}
    </ErrorBoundary>
  </StrictMode>,
);
