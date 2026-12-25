// Home's featured-game banner: big drawn art, name, tagline, players and one gold Play button; the game changes every few seconds
import { useMemo, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { GameArt } from '../art/GameArt';
import { Icon } from '../art/icons';
import { anyPriced, giveOf, priceOf } from '../coins/prices';
import { COIN_UI } from '../coins/text';
import { cx } from '../lib/cards';
import { FEATURE_ROTATE_MS, useFeatureRotation, useFeatureSwipe } from '../lib/featureRotation';
import { gameIsNew, listedGames, useSettings } from '../lib/settings';
import { homeOrder } from '../lib/favGames';
import { LearnButton } from '../learn/LearnButton';
import { GAME_CATALOG, gameInfo, type GameKind, type PublicSettings, type PublicUser } from '../types';
import '../styles/feature-rotate.css';

/** the banner's games in turn (only games on Home): Home's order */
const bannerGames = (s: PublicSettings | null, user: PublicUser | null): GameKind[] => homeOrder(listedGames(s), s, user).map((g) => g.kind);

/** the game to feature: the banner's first */
export const featuredGame = (s: PublicSettings | null, user: PublicUser | null): GameKind => bannerGames(s, user)[0] ?? GAME_CATALOG[0].kind;

interface Props {
  /** the usual pick; the card starts here and moves through every game on Home */
  kind: GameKind;
  /** opens the Play panel with the game shown picked */
  onPlay: (kind: GameKind) => void;
  /** opens the Play panel to join with a code */
  onCode: () => void;
  /** rejoin / waiting chip, shown over the art */
  chip?: ReactNode;
  /** the logged-in player: their favourite games lead the order */
  user?: PublicUser | null;
}

export function HomeFeatured({ kind: start, onPlay, onCode, chip, user = null }: Props) {
  const settings = useSettings();
  const list = useMemo(() => bannerGames(settings, user), [settings, user]);
  // held: a finger or the mouse on the card keeps this game
  const [held, setHeld] = useState(false);
  const { kind, step } = useFeatureRotation(start, list, held);
  const swipe = useFeatureSwipe(step);
  const g = gameInfo(kind);
  const isNew = gameIsNew(settings, g);
  // what a game costs each player, beside the player count while some games cost coins
  const price = priceOf(settings, kind);
  const hold = {
    onPointerEnter: (e: PointerEvent) => e.pointerType === 'mouse' && setHeld(true),
    onPointerLeave: () => setHeld(false),
    onPointerDown: (e: PointerEvent) => {
      setHeld(true);
      swipe.onPointerDown(e);
    },
    onPointerUp: (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') setHeld(false);
      swipe.onPointerUp(e);
    },
    onPointerCancel: () => setHeld(false),
  };
  const play = () => !swipe.swiped() && onPlay(kind);
  return (
    <section
      className={cx('nt-feature', held && 'is-held')}
      style={{ '--c1': g.colors[0], '--c2': g.colors[1], '--rotate-ms': `${FEATURE_ROTATE_MS}ms` } as CSSProperties}
      aria-label={`Featured: ${g.name}`}
      {...hold}
    >
      <button key={`art-${kind}`} type="button" className="nt-feature-art nt-feature-swap" tabIndex={-1} aria-hidden onClick={play}>
        <GameArt kind={kind} className="nt-float-slow" />
      </button>
      {list.length > 1 && (
        <>
          <button type="button" className="nt-feature-nav prev" aria-label="Previous game" onClick={() => step(-1)}>
            ‹
          </button>
          <button type="button" className="nt-feature-nav next" aria-label="Next game" onClick={() => step(1)}>
            ›
          </button>
        </>
      )}
      {list.length > 1 && <span key={`t-${kind}`} className="nt-feature-timer" aria-hidden />}
      <div className="nt-feature-top">
        {isNew ? <span className="nt-badge new">New</span> : <span className="nt-badge">Featured</span>}
        {chip}
        <LearnButton kind={kind} onPlay={onPlay} />
      </div>
      <div className="nt-feature-body">
        <div key={`txt-${kind}`} className="nt-feature-text nt-feature-swap">
          <h2 className="nt-title nt-feature-name">{g.name}</h2>
          <p className="nt-feature-tag">{g.tagline}</p>
          <span className="nt-feature-meta">
            <Icon name="friends" size={16} /> {g.minPlayers === g.maxPlayers ? g.maxPlayers : `${g.minPlayers}–${g.maxPlayers}`} players
            {g.teams && ' · 2v2'}
            {anyPriced(settings) && <b className={cx('nt-feature-price', price === 0 && 'is-free')}>{COIN_UI.gameLine(price, giveOf(settings, kind))}</b>}
          </span>
        </div>
        <div className="nt-feature-actions">
          <button type="button" className="nt-btn big nt-feature-play" onClick={play}>
            <Icon name="play" size={22} accent="#3a2400" /> Play {g.name}
          </button>
          <button type="button" className="nt-btn ghost nt-feature-code" onClick={onCode}>
            Have a code?
          </button>
        </div>
      </div>
    </section>
  );
}
