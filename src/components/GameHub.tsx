// Home's game rail: a tile per game in the catalog (drawn art, name, players, what a game costs), category chips, NEW and Last played marks; built for 40 games
import '../styles/land-hub.css';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { GameArt } from '../art/GameArt';
import { Icon } from '../art/icons';
import { anyPriced, giveOf, priceOf } from '../coins/prices';
import { PriceTag } from '../coins/PriceTag';
import { COIN_UI } from '../coins/text';
import { lastGame } from '../games/lastPlayed';
import { cx } from '../lib/cards';
import { gameIsNew, listedGames, useSettings } from '../lib/settings';
import { homeOrder } from '../lib/favGames';
import { filterGames, filterGroups, NO_FILTER } from '../hub/filter';
import { FilterBar, NoGameFits, SearchBox, useHindiNames } from '../hub/FilterBar';
import { isOfflineKind } from '../offline/games';
import { GAME_CATEGORIES, type GameCategory, type GameKind } from '../types';
import type { Auth } from '../useAuth';
import { FavGameButton } from './FavGameButton';
import { LearnButton } from '../learn/LearnButton';

type Cat = 'all' | 'new' | 'free' | GameCategory;

export function GameHub({ auth, onPick }: { auth?: Auth; onPick: (kind: GameKind) => void }) {
  // the category, the filters and the sorting are for now only: a refresh shows every game again
  const [picked, pick] = useState<Cat>('all');
  const [filter, setFilter] = useState(NO_FILTER);
  const last = lastGame();
  // games an admin hid or switched off are left out (still playable by code); the one played last keeps its ▶ mark
  const settings = useSettings();
  // my favourite games first (most played by me first), then NEW games, then most played by everyone (the server's last 30 days)
  const user = auth?.user ?? null;
  const favs = new Set(user?.favGames ?? []);
  const listed = homeOrder(listedGames(settings), settings, user);
  const facts = { settings, user, offline: isOfflineKind, hindi: useHindiNames(filter.text) };
  const shown = filterGames(listed, filter, facts);
  const fresh = shown.filter((g) => gameIsNew(settings, g));
  // some games cost coins: the free ones get a chip of their own
  const priced = anyPriced(settings);
  const free = priced ? shown.filter((g) => priceOf(settings, g.kind) === 0) : [];
  // a chip stays while its games are only filtered away
  const hasNew = listed.some((g) => gameIsNew(settings, g));
  const hasFree = priced && listed.some((g) => priceOf(settings, g.kind) === 0);
  const cat = (picked === 'new' && !hasNew) || (picked === 'free' && !hasFree) ? 'all' : picked;
  const games = cat === 'new' ? fresh : cat === 'free' ? free : shown.filter((g) => cat === 'all' || g.category === cat);
  const count = (c: GameCategory) => shown.filter((g) => g.category === c).length;
  const change = (c: Partial<typeof filter>) => setFilter((f) => ({ ...f, ...c }));
  // other games: the rail starts at its first one
  const rail = useRef<HTMLDivElement>(null);
  // in braces: newer Chrome's scrollTo answers with a promise, and React would take it for this effect's clean-up
  useEffect(() => {
    rail.current?.scrollTo({ left: 0 });
  }, [filter, cat]);
  return (
    <section className="hub" aria-label="Games">
      <nav className="hub-chips" role="tablist" aria-label="Game types">
        <FilterBar groups={filterGroups(listed, filter, facts, priced)} count={games.length} onChange={change} />
        <SearchBox
          text={filter.text}
          onText={(text) => {
            // a name is looked for in every category
            if (text && !filter.text) pick('all');
            change({ text });
          }}
        />
        <button type="button" role="tab" aria-selected={cat === 'all'} className={cx('hub-chip nt-chip', cat === 'all' && 'on')} onClick={() => pick('all')}>
          ✨ All <small>{shown.length}</small>
        </button>
        {hasNew && (
          <button type="button" role="tab" aria-selected={cat === 'new'} className={cx('hub-chip nt-chip', cat === 'new' && 'on')} onClick={() => pick('new')}>
            🆕 New <small>{fresh.length}</small>
          </button>
        )}
        {hasFree && (
          <button type="button" role="tab" aria-selected={cat === 'free'} className={cx('hub-chip nt-chip', cat === 'free' && 'on')} onClick={() => pick('free')}>
            🆓 Free <small>{free.length}</small>
          </button>
        )}
        {GAME_CATEGORIES.map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={cat === c.id} className={cx('hub-chip nt-chip', cat === c.id && 'on')} onClick={() => pick(c.id)}>
            {c.emoji} {c.name} <small>{count(c.id)}</small>
          </button>
        ))}
      </nav>
      {games.length === 0 ? (
        <NoGameFits
          onClear={() => {
            pick('all');
            setFilter(NO_FILTER);
          }}
        />
      ) : (
        <div ref={rail} className="hub-grid" role="list">
          {games.map((g, i) => (
            // the tile and, for logged-in players, its favourite star (a separate button over the art)
            <div key={g.kind} role="listitem" className={cx('hub-cell', favs.has(g.kind) && 'fav')}>
            <button
              type="button"
              className={cx('hub-tile', g.kind === last && 'last')}
              style={{ '--c1': g.colors[0], '--c2': g.colors[1], '--i': i } as CSSProperties}
              aria-label={`${g.name}: ${g.tagline}. ${g.minPlayers === g.maxPlayers ? g.maxPlayers : `${g.minPlayers} to ${g.maxPlayers}`} players${priced ? `. ${COIN_UI.costs(priceOf(settings, g.kind), giveOf(settings, g.kind))}` : ''}`}
              onClick={() => onPick(g.kind)}
            >
              <span className="hub-art" aria-hidden>
                <GameArt kind={g.kind} />
                {gameIsNew(settings, g) && <i className="hub-new nt-badge new">New</i>}
                {g.kind === last && <i className="hub-last">▶ Last played</i>}
                <PriceTag s={settings} kind={g.kind} />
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
            <LearnButton kind={g.kind} onPlay={onPick} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
