// Dev only (?ogCard=<kind>|default|cup|cup-<coins>|cup-entry|cup-entry-<coins>): the 1200×630 chat preview picture for invites; tools/og-images.mjs saves each as public/og/<name>.jpg
import '../styles/night.css';
import { OgCup } from '../cups/OgCup';
import { GAME_CATALOG } from '../types';
import { BaithakLogo, BaithakWordmark } from './BaithakLogo';
import { GameArt } from './GameArt';

const ALL = ['ludo', 'bluff', 'crazy7', 'rang', 'snakes', 'rmcs', 'darts', 'dots', 'colorwar', 'fruit', 'spikes', 'chess', 'carrom', 'bomb', 'seabattle', 'gomoku', 'uttt', 'wordhunt'];

/** kind: from the address on the dev page, given by the picture tool */
export function OgCard({ kind = new URLSearchParams(location.search).get('ogCard') || 'default' }: { kind?: string }) {
  const info = GAME_CATALOG.find((g) => g.kind === kind);
  const cup = /^cup(-entry)?(?:-(\d+))?$/.exec(kind);
  if (cup)
    return (
      <div className="nt-night" style={{ position: 'fixed', left: 0, top: 0 }}>
        <OgCup top={cup[1] ? null : Number(cup[2]) || null} entry={cup[1] ? Number(cup[2]) || 0 : null} />
      </div>
    );
  return (
    <div
      className="nt-night og-card"
      style={{ position: 'fixed', left: 0, top: 0, width: 1200, height: 630, overflow: 'hidden', background: '#120b2e', color: '#fff' }}
    >
      {info ? (
        <div style={{ position: 'absolute', inset: 0 }}>
          <GameArt kind={info.kind} />
        </div>
      ) : (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 14, padding: 14, opacity: 0.85 }}>
          {ALL.map((k) => (
            <div key={k} style={{ borderRadius: 18, overflow: 'hidden' }}>
              <GameArt kind={k} />
            </div>
          ))}
        </div>
      )}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: info
            ? 'linear-gradient(180deg, rgba(18,11,46,0) 35%, rgba(18,11,46,.72) 68%, rgba(18,11,46,.94) 100%)'
            : 'radial-gradient(ellipse at 50% 55%, rgba(18,11,46,.9) 0%, rgba(18,11,46,.6) 55%, rgba(18,11,46,.2) 100%)',
        }}
      />
      {info ? (
        <div style={{ position: 'absolute', left: 56, right: 56, bottom: 44, display: 'flex', alignItems: 'flex-end', gap: 28 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ font: '900 30px/1 system-ui, sans-serif', color: '#ffd75e', letterSpacing: 1, marginBottom: 12 }}>JOIN MY GAME</div>
            <div
              style={{
                font: `900 ${info.name.length > 16 ? 66 : info.name.length > 11 ? 80 : 96}px/1.08 system-ui, sans-serif`,
                textShadow: '0 6px 0 #4a0d22, 0 10px 30px rgba(0,0,0,.6)',
              }}
            >
              {info.emoji} {info.name.replace(/-/g, '\u2011')}
            </div>
          </div>
          <Brand />
        </div>
      ) : (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', alignContent: 'center', gap: 22 }}>
          <BaithakLogo size={190} />
          <BaithakWordmark size={92} showVariant />
          <div style={{ font: '800 34px/1 system-ui, sans-serif', color: '#ffd75e' }}>{GAME_CATALOG.length} free games to play with friends</div>
        </div>
      )}
    </div>
  );
}

/** logo and "Game Baithak WIDE", bottom right */
function Brand() {
  return (
    <div style={{ display: 'grid', justifyItems: 'end', gap: 8, flex: 'none' }}>
      <BaithakLogo size={110} />
      <BaithakWordmark size={46} showVariant />
    </div>
  );
}
