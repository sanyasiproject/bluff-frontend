// Home's game rail: a tile per game in the catalog (drawn art, name, players), category chips, NEW and Last played marks; built for 40 games
import '../styles/land-hub.css';
import { useState, type CSSProperties } from 'react';
import { GameArt } from '../art/GameArt';
import { Icon } from '../art/icons';
import { lastGame } from '../games/lastPlayed';
import { cx } from '../lib/cards';
import { loadPref, savePref } from '../lib/storage';
import { gameIsNew, listedGames, useSettings } from '../lib/settings';
import { homeOrder } from '../lib/favGames';
import { GAME_CATEGORIES, type GameCategory, type GameKind } from '../types';
import type { Auth } from '../useAuth';
import { FavGameButton } from './FavGameButton';

type Cat = 'all' | 'new' | GameCategory;
const CAT_KEY = 'hubCategory';
const isCat = (v: string | null): v is Cat => v === 'all' || v === 'new' || GAME_CATEGORIES.some((c) => c.id === v);

export function GameHub({ auth, onPick }: { auth?: Auth; onPick: (kind: GameKind) => void }) {
  const [picked, setCat] = useState<Cat>(() => {
    const v = loadPref(CAT_KEY);
    return isCat(v) ? v : 'all';
  });
  const last = lastGame();
  const pick = (c: Cat) => {
    setCat(c);
    savePref(CAT_KEY, c);
  };
  // games an admin hid or switched off are left out (still playable by code); the one played last keeps its ▶ mark
  const settings = useSettings();
  // my favourite games first (most played by me first), then most played by everyone (the server's last 30 days); NEW games have a chip
  const user = auth?.user ?? null;
  const favs = new Set(user?.favGames ?? []);
  const shown = homeOrder(listedGames(settings), settings, user);
  const fresh = shown.filter((g) => gameIsNew(settings, g));
  const cat = picked === 'new' && fresh.length === 0 ? 'all' : picked;
  const games = cat === 'new' ? fresh : shown.filter((g) => cat === 'all' || g.category === cat);
  const count = (c: GameCategory) => shown.filter((g) => g.category === c).length;
  return (
    <section className="hub" aria-label="Games">
      <nav className="hub-chips" role="tablist" aria-label="Game types">
        <button type="button" role="tab" aria-selected={cat === 'all'} className={cx('hub-chip nt-chip', cat === 'all' && 'on')} onClick={() => pick('all')}>
          ✨ All <small>{shown.length}</small>
        </button>
        {fresh.length > 0 && (
          <button type="button" role="tab" aria-selected={cat === 'new'} className={cx('hub-chip nt-chip', cat === 'new' && 'on')} onClick={() => pick('new')}>
            🆕 New <small>{fresh.length}</small>
          </button>
        )}
        {GAME_CATEGORIES.map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={cat === c.id} className={cx('hub-chip nt-chip', cat === c.id && 'on')} onClick={() => pick(c.id)}>
            {c.emoji} {c.name} <small>{count(c.id)}</small>
          </button>
        ))}
      </nav>
      <div className="hub-grid" role="list">
        {games.map((g, i) => (
          // the tile and, for logged-in players, its favourite star (a separate button over the art)
          <div key={g.kind} role="listitem" className={cx('hub-cell', favs.has(g.kind) && 'fav')}>
          <button
            type="button"
            className={cx('hub-tile', g.kind === last && 'last')}
            style={{ '--c1': g.colors[0], '--c2': g.colors[1], '--i': i } as CSSProperties}
            aria-label={`${g.name}: ${g.tagline}. ${g.minPlayers === g.maxPlayers ? g.maxPlayers : `${g.minPlayers} to ${g.maxPlayers}`} players`}
            onClick={() => onPick(g.kind)}
          >
            <span className="hub-art" aria-hidden>
              <GameArt kind={g.kind} />
              {gameIsNew(settings, g) && <i className="hub-new nt-badge new">New</i>}
              {g.kind === last && <i className="hub-last">▶ Last played</i>}
            </span>
            <span className="hub-body">
              <b className="hub-name">{g.name}</b>
              <span className="hub-tag">{g.tagline}</span>
              <span className="hub-meta">
                <Icon name="friends" size={14} /> {g.minPlayers === g.maxPlayers ? g.maxPlayers : `${g.minPlayers}–${g.maxPlayers}`}
                {g.teams && ' · 2v2'}
              </span>
            </span>
          </button>
          {user && auth && <FavGameButton name={g.name} on={favs.has(g.kind)} onSet={(on) => auth.setFavGame(g.kind, on)} />}
          </div>
        ))}
      </div>
    </section>
  );
}
