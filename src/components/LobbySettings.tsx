import '../styles/game-suggest.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { GameArt } from '../art/GameArt';
import { hasLearn } from '../learn';
import { LearnButton } from '../learn/LearnButton';
import { Icon } from '../art/icons';
import { anyPriced, giveOf, priceOf, stakeLimit, talkCost } from '../coins/prices';
import { PriceTag } from '../coins/PriceTag';
import { COIN_UI, tagCoins } from '../coins/text';
import { useMyCoins } from '../coins/wallet';
import { useBack } from '../lib/back';
import { cx } from '../lib/cards';
import { formatCoins, compactCoins, stakeLabel } from '../lib/coins';
import { PluggedHelp, PluggedSettings, pluggedSummary } from '../games/GameOptions';
import { mindPlayers } from '../games/mindPlayers';
import { OpenOther } from '../handoff/OpenOther';
import { VoiceSettings } from './VoiceSettings';
import { CardRules } from './CardRules';
import { chatOn, gameDefaults, gameIsNew, gameListed, useSettings } from '../lib/settings';
import { WatchTalkRow } from './WatchTalk';
import { PairsRow } from './SharedSeats';
import { CoHostNote } from './CoHost';
import { RANK_UI } from '../rank/text';
import { lobbySides } from '../lib/seatShare';
import { getLang } from '../lib/i18n/lang';
import { sayInRoom } from '../lib/roomChat';
import { watcherMuted } from '../lib/watchTalk';
import {
  BOT_LEVEL_NAMES,
  canSetGame,
  RANKED_TIMER_TEXT,
  GAME_CATALOG,
  gameInfo,
  isPlugged,
  paidChoices,
  BOT_LEVELS,
  BOT_STAKE_CAPS,
  botStakeCap,
  stakeLevelOf,
  CRAZY7_MAX_PICKS,
  RANG_MAX_PICKS,
  SHIELD_MAX_CARDS,
  STAKES,
  type BotLevel,
  type GameConfig,
  type GameInfo,
  type GameKind,
  type PublicSettings,
  type RoomView,
  TURN_SECONDS,
  TURN_TIMER,
  type TurnSeconds,
  seatLimitOf,
  seatRulesOf,
} from '../types';

/** picker lines for the hand-wired games and a few registry games */
const GAME_DESC: Partial<Record<GameKind, string>> = {
  bluff: 'Lie about your cards, catch the liars',
  crazy7: 'Match suit or number; a 7 makes the next player pick 2',
  rang: 'Match colour or number; Skip, Reverse, +2 and wilds',
  gomoku: 'Take turns placing stones; five in a row wins',
  sikka: 'Drop coins in turns; line them up to win',
  goti: 'Jump over gotis to take them; crown your kings',
  kanche: 'Drop a marble, tilt the tray; lock groups of your colour',
  bingo: 'Arrange 1 to 25, call numbers; 5 lines is BINGO',
  nava: 'Place and slide gotis; three in a line takes one',
  rasta: 'Step or build a wall; first across wins',
  ank: 'Same six numbers for all; get closest to the target',
  tapu: 'Step, then sink a tile; last one who can move wins',
  sprint: 'Same road for all; dodge, race, first across wins',
  nim: 'Take coins from one pile; leave them no good move',
  wythoff: 'Take from one pile, or the same from both',
  fibnim: 'Take up to twice what they just took',
  grundy: 'Split a pile into two unequal piles',
  staircase: 'Move coins down the stairs; make the last move',
  coinrow: 'Take from either end; biggest total wins',
  stonerow: 'Take the first piles, up to twice the biggest take',
  chomp: 'Eat the bar, but never the poison square',
  domineering: 'You lay down, they lay across; last to fit wins',
  aaina: 'Push mirrors, bend every beam, light your murals',
  khazana: 'Ask, read their tips, dig the treasure first',
  uttt: 'Nine tic-tac-toe boards; your move picks their board',
  wordhunt: 'Same letters for all; trace words, unique ones score double',
};

/** the lobby's settings tabs (landscape drawer); portrait shows them all at once */
export type LobbyTab = 'game' | 'stakes' | 'extras' | 'help' | 'voice';

/** what a bot level lets the table stake, in a few words */
const capText = (cap: number, fee: number) => (cap === 0 ? (fee > 0 ? COIN_UI.noStake : 'Free only') : `Up to 🪙 ${compactCoins(cap)}`);

/** host: how well the bots play, three even choices that each show what can be staked against them. fee: the game's own price (RoomView.fee) */
export function BotLevelPicker({ value, fee = 0, onPick }: { value: BotLevel; fee?: number; onPick: (level: BotLevel) => void }) {
  return (
    <div className="setting-row stacked">
      <div className="grow">
        <b>🤖 Bot level</b>
        <span>Stronger bots count every card and remember how you play</span>
      </div>
      <div className="level-seg" role="group" aria-label="Bot level">
        {BOT_LEVELS.map((level) => (
          <button
            key={level}
            type="button"
            className={cx('level-chip', level === value && 'on')}
            aria-pressed={level === value}
            onClick={() => level !== value && onPick(level)}
          >
            <b>{BOT_LEVEL_NAMES[level]}</b>
            <small>{capText(BOT_STAKE_CAPS[level], fee)}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

interface OptionProps {
  on: boolean;
  disabled: boolean;
  title: string;
  desc: string;
  onClick: () => void;
  /** a small picture on the left (the game picker's art, shown sideways only) */
  art?: ReactNode;
  /** what the game costs, in words: shows where the picture and its price tag don't */
  price?: string;
}

/** a game's price in words; nothing while every game is free */
const priceLine = (s: PublicSettings | null, kind: GameKind): string | undefined =>
  anyPriced(s) ? COIN_UI.gameLine(priceOf(s, kind), giveOf(s, kind)) : undefined;

/** a newer setting: title, a few words on what it does, and its switch on the right */
export function SettingRow({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <div className="setting-row">
      <div className="grow">
        <b>{title}</b>
        <span>{desc}</span>
      </div>
      {children}
    </div>
  );
}

/** two or more small choices side by side */
export function Choice<T>({ value, options, onPick }: { value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div className="mini-seg" role="group">
      {options.map(([v, label]) => (
        <button key={label} className={cx(v === value && 'on')} aria-pressed={v === value} onClick={() => v !== value && onPick(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function Option({ on, disabled, title, desc, onClick, art, price }: OptionProps) {
  return (
    <button type="button" className={cx('option', on && 'on', !!art && 'has-art')} disabled={disabled} aria-pressed={on} onClick={onClick}>
      {art && (
        <span className="option-art" aria-hidden>
          {art}
        </span>
      )}
      <b>{title}</b>
      <span>{desc}</span>
      {price && <small className="option-price">{price}</small>}
    </button>
  );
}

/** host picks how many coins each player puts in; everyone sees what it means. Bots cap it by their level and put in nothing. fee: the game's own price (RoomView.fee) */
export function StakePicker({ stake, players, config, bots, isHost, limit, fee = 0, give = 0, onPick }: { stake: number; players: number; config: GameConfig; bots: boolean; isHost: boolean; limit?: ReturnType<typeof stakeLimit>; fee?: number; /** coins the game gives for playing it to the end */ give?: number; onPick: (n: number) => void }) {
  const pot = stake * Math.max(players, 2);
  const cap = botStakeCap(config);
  const coinCap = limit?.cap ?? Infinity;
  // Crazy 7 bots always play their best; Bluff's are named by their level
  const who = config.game === 'crazy7' || config.game === 'rang' ? 'Bots' : `${BOT_LEVEL_NAMES[stakeLevelOf(config)]} bots`;
  return (
    <>
      <p className="label">🪙 Coins at stake (per player)</p>
      {isHost && (
        <div className="stake-grid">
          {STAKES.map((s) => (
            <button
              key={s}
              type="button"
              className={cx('stake-chip', s === stake && 'on', s === 0 && fee > 0 && 'none')}
              aria-pressed={s === stake}
              disabled={(bots && s > cap) || s > coinCap}
              onClick={() => onPick(s)}
            >
              {s === 0 && fee > 0 ? COIN_UI.noStake : stakeLabel(s)}
            </button>
          ))}
        </div>
      )}
      <div className={cx('stake-explain', stake > 0 && 'live')}>
        {stake === 0 && fee > 0 ? (
          <>
            <b>{COIN_UI.noStake}</b>
            <span>{COIN_UI.noStakeNote(fee)}</span>
          </>
        ) : stake === 0 ? (
          <>
            <b>{give > 0 ? COIN_UI.gives(give) : 'Free game'}</b>
            <span>{give > 0 ? COIN_UI.givesShort : 'Just for fun · guests can play'}</span>
          </>
        ) : (
          <>
            <b>
              Everyone puts in 🪙 {formatCoins(stake)} · Winner takes 🪙 {formatCoins(pot)}
            </b>
            <span>
              {bots ? 'Bots put in nothing · coins lost to a bot are gone' : 'Paid only when the game finishes · log in needed'}
            </span>
            {fee > 0 && <span>{COIN_UI.gamePriceEach(fee)}</span>}
            {give > 0 && <span>{COIN_UI.gives(give)}</span>}
          </>
        )}
        {/* what the bots allow, inside the box so it never crowds the chips */}
        {isHost && bots && cap <= coinCap && <span className="stake-bots">🤖 {cap === 0 ? (fee > 0 ? `${who} play only without a stake` : `${who} play only free games`) : `${who} play for up to 🪙 ${compactCoins(cap)}`}</span>}
        {/* ... or what the poorest person at the table allows */}
        {isHost && limit && coinCap < STAKES[STAKES.length - 1] && (!bots || coinCap < cap) && <span className="stake-bots">{COIN_UI.stakeLimit(coinCap, limit.me ? null : limit.name)}</span>}
      </div>
    </>
  );
}

/** one game suggestion per phone every this long (ms) */
const SUGGEST_GAP = 10_000;
let lastSuggest = 0;
/** the felt's 🎮 All games pill: the next game list shown opens unfolded */
let browseNext = false;
export function openGameList(): void {
  browseNext = true;
}

/** not the host (players and watchers): every listed game to look at, read-only; a tapped one can be suggested to the room in one chat line */
function GameBrowse({ view, isBluff }: { view: RoomView; isBluff: boolean }) {
  const settings = useSettings();
  const [open, setOpen] = useState(() => browseNext);
  useEffect(() => {
    browseNext = false;
  }, []);
  const [pick, setPick] = useState<GameKind | null>(null);
  const [note, setNote] = useState<{ key: number; text: string } | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // only someone who can post in the room's chat gets Suggest (chat on, a watcher not muted by the host)
  const canSay = chatOn(settings, 'room') && !watcherMuted(view);
  // a suggestion is a typed line: it can cost coins
  const cost = talkCost(settings, 'typed', useMyCoins());
  const cant = cost.short || cost.login;
  const cur = view.config.game;
  const say = (text: string) => {
    setNote({ key: Date.now(), text });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(null), 2600);
  };
  const suggest = async (g: GameInfo) => {
    if (Date.now() - lastSuggest < SUGGEST_GAP) return say('Wait a moment before the next one');
    lastSuggest = Date.now();
    // in the sender's language: Hindi when the app is in Hindi
    const text = getLang() === 'hi' ? `🎮 चलो ${(await import('../lib/i18n/translate')).tr(g.name)} खेलते हैं!` : `🎮 Let's play ${g.name}!`;
    const err = await sayInRoom(text);
    if (err) {
      lastSuggest = 0;
      return say(err);
    }
    setPick(null);
    setOpen(false);
    say('Sent to the room');
  };
  return (
    <section className="panel game-browse">
      <button type="button" className="fold-head" aria-expanded={open} onClick={() => (setOpen((o) => !o), setPick(null))}>
        <h2 className="section-title">Game</h2>
        <span className={cx('fold-btn', open && 'open')}>
          {open ? 'Hide' : 'All games'} <i aria-hidden>▾</i>
        </span>
      </button>
      <div className="seg game-seg">
        {/* folded: the game picked; open: every listed game. A tap never changes the game */}
        {GAME_CATALOG.filter((g) => g.kind === cur || (g.kind === 'bluff' && isBluff) || (open && gameListed(settings, g.kind))).map((g) => {
          const on = g.kind === cur || (g.kind === 'bluff' && isBluff);
          return (
            <div key={g.kind} className={cx('sg-tile', pick === g.kind && 'picked')}>
              <Option
                on={on}
                disabled={false}
                title={`${g.emoji} ${g.name}${gameIsNew(settings, g) ? ' 🆕' : ''}`}
                art={
                  <>
                    <GameArt kind={g.kind} />
                    {gameIsNew(settings, g) && <i className="nt-badge new">New</i>}
                    <PriceTag s={settings} kind={g.kind} className="cn-on-art" />
                  </>
                }
                price={priceLine(settings, g.kind)}
                desc={GAME_DESC[g.kind] ?? g.tagline}
                onClick={() => (open ? setPick(on || pick === g.kind ? null : g.kind) : setOpen(true))}
              />
              <LearnButton kind={g.kind} className="under" config={on ? view.config : undefined} />
              {pick === g.kind && canSay && (
                <button type="button" className={cx('sg-btn', cost.price > 0 && 'priced', cant && 'cn-off')} disabled={cant} onClick={() => void suggest(g)}>
                  {cost.price > 0 ? `💬 Suggest · 🪙 ${tagCoins(cost.price)}` : '💬 Suggest'}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {/* with a co-host in the room, the hint names both */}
      {open && view.coHostId && <p className="muted small sg-hint">{canSay ? 'The host or the co-host changes the game: tap one to suggest it' : 'The host or the co-host changes the game'}</p>}
      {open && !view.coHostId && <p className="muted small sg-hint">{canSay ? 'Only the host changes the game: tap one to suggest it' : 'Only the host changes the game'}</p>}
      {open && canSay && cant && <p className="cn-have warn">{cost.login ? COIN_UI.talkLogin : COIN_UI.talkNeed(cost.price)}</p>}
      {note && (
        <p key={note.key} className="sg-note" role="status">
          {note.text}
        </p>
      )}
    </section>
  );
}

interface BodyProps {
  view: RoomView;
  isHost: boolean;
  coinsOn: boolean;
  /** the open tab in landscape; null in portrait, where every section shows */
  tab: LobbyTab | null;
  set: (patch: Partial<GameConfig>) => void;
  onLesson: (game: GameKind) => void;
}

/** every game setting block: host controls, the read-only summary for others, help and voice */
export function SettingsBody({ view, isHost, coinsOn, tab, set, onLesson }: BodyProps) {
  // remote switches: hidden or switched-off games stay out of the picker (the room's own game stays)
  const settings = useSettings();
  // the host or the co-host: the game and its rules (stake, bets, bots' level and voice stay the host's)
  const canGame = canSetGame(view);
  /** the host's game list folds away to the game picked; the arrow opens every game */
  const [gamesOpen, setGamesOpen] = useState(false);
  const land = tab !== null;
  const show = (t: LobbyTab) => tab === null || tab === t;
  // the game's own settings panel has rows on every tab but Help
  const settingsOpen = !land || (tab !== 'help' && tab !== 'voice');
  const setLesson = onLesson;
  const crazy7 = view.config.game === 'crazy7';
  const rang = view.config.game === 'rang';
  const plugged = isPlugged(view.config.game);
  const isBluff = !crazy7 && !rang && !plugged;
  const info = gameInfo(view.config.game);
  const stake = view.config.stake;
  // the game's own price now
  const fee = view.fee ?? 0;
  const pot = stake * view.players.length;
  const bots = view.players.filter((p) => p.bot);
  const twists = !view.config.kismat && !view.config.seedhi ? 'classic' : view.config.kismat && view.config.seedhi ? 'chaos' : null;
  return (
    <>
      {!canGame && show('game') && <GameBrowse view={view} isBluff={isBluff} />}
      {/* the co-host: what they may do, and the host's own settings to read */}
      {canGame && !isHost && show('game') && <CoHostNote view={view} coinsOn={coinsOn} />}

      {!canGame && show('game') && (
        <section className="panel settings-summary">
          <h2 className="section-title">Game settings</h2>
          <div className="summary-chips">
            <span className="game-chip">{info.emoji} {info.name}</span>
            {typeof view.ranked === 'boolean' && <span className="ranked-chip">{RANK_UI.chip}</span>}
            {fee > 0 && <span>{COIN_UI.gamePrice(fee)}</span>}
            {fee > 0 ? stake > 0 && <span>{COIN_UI.stakeEach(stake)}</span> : (stake > 0 || !view.give) && <span>{stake > 0 ? `🪙 ${formatCoins(stake)} each` : '🆓 Free game'}</span>}
            {!!view.give && <span>{COIN_UI.gives(view.give)}</span>}
            {!rang && !plugged && <span>🎴 {view.config.decks === 2 ? '2 decks' : '1 deck'}</span>}
            {plugged ? (
              pluggedSummary(view).map((b) => <span key={b}>{b}</span>)
            ) : rang ? (
              <>
                <span>
                  🂠 Up to {view.config.rangPicks ?? 1} pick{(view.config.rangPicks ?? 1) > 1 ? 's' : ''}
                </span>
                <span>{view.config.rangStack !== false ? '➕ +2/+4 stack' : '➕ No stacking'}</span>
                {view.config.rangChallenge !== false && <span>⚔️ Challenge +4</span>}
                {view.config.rangSwap && <span>🔄 7-0 swap</span>}
                {view.config.rangDoubles && <span>👯 Doubles</span>}
                {view.config.rangForce && <span>⚡ Force play</span>}
                {(view.config.rangTime ?? 0) > 0 && <span>⏱ {view.config.rangTime} min game</span>}
                {(view.config.rangHand ?? 7) !== 7 && <span>🃏 {view.config.rangHand} cards each</span>}
                {(view.config.rangMissed ?? 2) !== 2 && <span>📢 Miss last card: pick {view.config.rangMissed}</span>}
                {view.config.teams && <span>👥 2 vs 2</span>}
              </>
            ) : crazy7 ? (
              <>
                <span>🃏 {view.config.handSize} cards each</span>
                <span>
                  🂠 Up to {view.config.maxPicks} pick{view.config.maxPicks > 1 ? 's' : ''}
                </span>
                <span>{view.config.stack7 ? '7️⃣ 7s stack' : '7️⃣ No stacking'}</span>
                {view.config.c7Power && <span>⚡ Power cards</span>}
              </>
            ) : (
              <>
                <span>{view.config.bluffRule === 'one' ? '👆 Pick one card' : '🃏 Show all cards'}</span>
                {view.config.peeks > 0 && <span>🔍 {view.config.peeks} peek{view.config.peeks > 1 ? 's' : ''}</span>}
                {view.config.shields > 0 && <span>🔒 {view.config.shields} shield{view.config.shields > 1 ? 's' : ''}</span>}
                {view.config.bets && <span>🎲 Bets on calls</span>}
                {view.config.teams && <span>👥 2 vs 2</span>}
                {view.config.saza && <span>🤡 Saza for the loser</span>}
                {view.config.kismat && <span>🍀 Kismat card</span>}
                {view.config.seedhi && <span>🪜 Seedhi</span>}
                {view.config.secretLies && <span>🤐 Lies stay secret</span>}
                {bots.length > 0 && <span>🤖 {BOT_LEVEL_NAMES[view.config.botLevel ?? 'expert']} bots</span>}
              </>
            )}
            {lobbySides(view) && <span>👥 2 per side</span>}
            {view.config.voice === false && <span>🔇 No voice</span>}
            {view.config.turnTimer && <span>⏰ {view.config.turnSec ?? TURN_TIMER.turnSec}s turns</span>}
          </div>
          {stake > 0 && <p className="muted small">Winner takes 🪙 {formatCoins(pot)}</p>}
          {/* the 2-sided mind games: what 2, 3 or 4 players play */}
          {plugged && mindPlayers(view.config.game) && <p className="muted small">{`👥 ${mindPlayers(view.config.game)}`}</p>}
          {bots.length > 0 && <p className="muted small">🤖 Bots put in nothing · coins lost to a bot are gone</p>}
          {typeof view.ranked === 'boolean' && <p className="muted small">{RANK_UI.summary}</p>}
        </section>
      )}

      {canGame && show('game') && (
        <section className="panel">
          <button type="button" className="fold-head" aria-expanded={gamesOpen} onClick={() => setGamesOpen((open) => !open)}>
            <h2 className="section-title">Game</h2>
            <span className={cx('fold-btn', gamesOpen && 'open')}>
              {gamesOpen ? 'Hide' : 'All games'} <i aria-hidden>▾</i>
            </span>
          </button>
          <div className="seg game-seg">
            {/* every game in the catalog (folded: only the game picked); one too big for the seated players can't be picked */}
            {/* Pair up on: a game that shares seats takes 2 people a seat */}
            {GAME_CATALOG.filter((g) => g.kind === view.config.game || (g.kind === 'bluff' && isBluff) || (gamesOpen && gameListed(settings, g.kind))).map((g) => {
              const pick = { ...view.config, game: g.kind };
              const cap = seatLimitOf(g.kind, seatRulesOf(pick, !!view.cupMatch)) * (lobbySides({ ...view, config: pick }) ? 2 : 1);
              return (
              <div key={g.kind} className="sg-tile">
              <Option
                on={view.config.game === g.kind || (g.kind === 'bluff' && isBluff)}
                disabled={view.players.length > cap}
                title={`${g.emoji} ${g.name}${gameIsNew(settings, g) ? ' 🆕' : ''}`}
                art={
                  <>
                    <GameArt kind={g.kind} />
                    {gameIsNew(settings, g) && <i className="nt-badge new">New</i>}
                    <PriceTag s={settings} kind={g.kind} className="cn-on-art" />
                  </>
                }
                price={priceLine(settings, g.kind)}
                desc={view.players.length > cap ? `Up to ${cap} players: move someone to watching first` : (GAME_DESC[g.kind] ?? g.tagline)}
                // a switch to another game takes the admin's option defaults for it
                // folded: the picked tile opens the list; picking a game folds it again
                onClick={() => {
                  if (!gamesOpen) return setGamesOpen(true);
                  const defaults = g.kind !== view.config.game ? gameDefaults(settings, g.kind) : undefined;
                  if (g.kind !== view.config.game) set({ game: g.kind, ...(defaults && { opts: { ...view.config.opts, ...defaults } }) });
                  setGamesOpen(false);
                }}
              />
              <LearnButton kind={g.kind} className="under" config={g.kind === view.config.game ? view.config : undefined} />
              </div>
              );
            })}
          </div>
        </section>
      )}

      {canGame && plugged && settingsOpen && <PluggedSettings view={view} land={land} show={show} coinsOn={coinsOn} set={set} isHost={isHost} />}

      {canGame && crazy7 && settingsOpen && (
        <section className="panel">
          {!land && <h2 className="section-title">Game settings</h2>}
          {isHost && coinsOn && show('stakes') && <StakePicker stake={stake} players={view.players.length} config={view.config} bots={bots.length > 0} isHost={isHost} limit={stakeLimit(view)} fee={fee} give={view.give} onPick={(n) => set({ stake: n })} />}
          {show('game') && (
          <>
          <SettingRow title="🃏 Cards each" desc="Dealt to every player at the start">
            <Choice<5 | 7> value={view.config.handSize} options={[[5, '5'], [7, '7']]} onPick={(n) => set({ handSize: n })} />
          </SettingRow>
          <div className="setting-row stacked">
            <div className="grow">
              <b>🂠 Picks per turn</b>
              <span>When nothing matches, 1 card is picked for you. Above 1 you may pick more or Pass to stop early.</span>
            </div>
            <div className="mini-seg pick-seg" role="group" aria-label="Picks per turn">
              {Array.from({ length: CRAZY7_MAX_PICKS }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  className={cx(view.config.maxPicks === n && 'on')}
                  aria-pressed={view.config.maxPicks === n}
                  onClick={() => view.config.maxPicks !== n && set({ maxPicks: n })}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          </>
          )}
          {show('extras') && (
          <>
          <SettingRow title="7️⃣ Stack 7s" desc={view.config.c7Power ? 'Answer a 7 or a 2 with a 7 or a 2: the next player picks the total' : 'Answer a 7 with a 7: the next player picks 4, then 6…'}>
            <Choice value={view.config.stack7} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ stack7: on })} />
          </SettingRow>
          <SettingRow title="⚡ Power cards" desc="J changes the suit · 8 skips the next player · A reverses · 2 makes the next player pick 2">
            <Choice value={view.config.c7Power === true} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ c7Power: on })} />
          </SettingRow>
          </>
          )}
          {show('game') && (
          <>
          <p className="label">Cards</p>
          <div className="seg">
            <Option on={view.config.decks === 1} disabled={false} title="1 deck" desc="52 cards" onClick={() => set({ decks: 1 })} />
            <Option on={view.config.decks === 2} disabled={false} title="2 decks" desc="104 cards, more 7s" onClick={() => set({ decks: 2 })} />
          </div>
          </>
          )}
        </section>
      )}

      {canGame && rang && settingsOpen && (
        <section className="panel">
          {!land && <h2 className="section-title">Game settings</h2>}
          {isHost && coinsOn && show('stakes') && <StakePicker stake={stake} players={view.players.length} config={view.config} bots={bots.length > 0} isHost={isHost} limit={stakeLimit(view)} fee={fee} give={view.give} onPick={(n) => set({ stake: n })} />}
          {show('game') && (
          <div className="setting-row stacked">
            <div className="grow">
              <b>🂠 Picks per turn</b>
              <span>Nothing fits? Keep picking until a card fits, up to this many. At 1 you pick one card, then play it or pass.</span>
            </div>
            <div className="mini-seg pick-seg" role="group" aria-label="Picks per turn">
              {Array.from({ length: RANG_MAX_PICKS }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  className={cx((view.config.rangPicks ?? 1) === n && 'on')}
                  aria-pressed={(view.config.rangPicks ?? 1) === n}
                  onClick={() => (view.config.rangPicks ?? 1) !== n && set({ rangPicks: n })}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          )}
          {show('extras') && (
          <>
          <SettingRow title="➕ Stack +2 and +4" desc="Answer a +2 with a +2 or +4, a +4 with a +4: the next player picks the total">
            <Choice value={view.config.rangStack !== false} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ rangStack: on })} />
          </SettingRow>
          <SettingRow title="⚔️ Challenge the +4" desc="Hit by a +4? Challenge it: if they held the colour, they take the +4 back and pick 4; if not, you pick 6">
            <Choice value={view.config.rangChallenge !== false} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ rangChallenge: on })} />
          </SettingRow>
          <SettingRow title="🔄 7-0 swap" desc="A 7 swaps hands with a player you pick · a 0 passes every hand on">
            <Choice value={view.config.rangSwap === true} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ rangSwap: on })} />
          </SettingRow>
          <SettingRow title="👯 Doubles" desc="On a number, put down all your cards of that number at once (on a 4: every 4 you hold)">
            <Choice value={view.config.rangDoubles === true} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ rangDoubles: on })} />
          </SettingRow>
          <SettingRow title="⚡ Force play" desc="A card you pick that fits is played at once">
            <Choice value={view.config.rangForce === true} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ rangForce: on })} />
          </SettingRow>
          </>
          )}
          {show('game') && (
          <SettingRow title="🃏 Cards each" desc="Dealt to every player at the start">
            <Choice<5 | 7 | 10> value={view.config.rangHand ?? 7} options={[[5, '5'], [7, '7'], [10, '10']]} onPick={(n) => set({ rangHand: n })} />
          </SettingRow>
          )}
          {show('extras') && (
          <SettingRow title="📢 Forgot last card" desc="Cards picked by a player caught not saying last card">
            <Choice<1 | 2 | 4> value={view.config.rangMissed ?? 2} options={[[1, '1'], [2, '2'], [4, '4']]} onPick={(n) => set({ rangMissed: n })} />
          </SettingRow>
          )}
          {show('game') && (
          <>
          {/* stacked: three wide choices leave the text no room beside them */}
          <div className="setting-row stacked">
            <div className="grow">
              <b>⏱ Game time</b>
              <span>When time runs out, the fewest points left win; equal points share the place</span>
            </div>
            <div className="mini-seg" role="group" aria-label="Game time">
              {([[0, 'No limit'], [3, '3 min'], [5, '5 min']] as const).map(([n, label]) => (
                <button key={n} className={cx((view.config.rangTime ?? 0) === n && 'on')} aria-pressed={(view.config.rangTime ?? 0) === n} onClick={() => (view.config.rangTime ?? 0) !== n && set({ rangTime: n })}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <SettingRow title="👥 Teams" desc="2 vs 2: partners sit opposite; when one goes out, both win">
            <Choice value={view.config.teams} options={[[false, 'Off'], [true, '2 vs 2']]} onPick={(on) => set({ teams: on })} />
          </SettingRow>
          </>
          )}
        </section>
      )}

      {canGame && isBluff && settingsOpen && <section className="panel">
        {!land && <h2 className="section-title">Game settings</h2>}
        {/* the bots' level comes first: it sets how much can be staked */}
        {isHost && bots.length > 0 && show('stakes') && <BotLevelPicker value={view.config.botLevel ?? 'expert'} fee={fee} onPick={(level) => set({ botLevel: level })} />}
        {isHost && coinsOn && show('stakes') && <StakePicker stake={stake} players={view.players.length} config={view.config} bots={bots.length > 0} isHost={isHost} limit={stakeLimit(view)} fee={fee} give={view.give} onPick={(n) => set({ stake: n })} />}
        {show('game') && (
        <>
        <p className="label">Cards</p>
        <div className="seg">
          <Option on={view.config.decks === 1} disabled={!canGame} title="1 deck" desc="52 cards" onClick={() => set({ decks: 1 })} />
          <Option on={view.config.decks === 2} disabled={!canGame} title="2 decks" desc="104 cards" onClick={() => set({ decks: 2 })} />
        </div>
        <p className="label">When someone calls bluff</p>
        <div className="seg">
          <Option
            on={view.config.bluffRule === 'all'}
            disabled={!canGame}
            title="Show all"
            desc="Every card of that play is turned over"
            onClick={() => set({ bluffRule: 'all' })}
          />
          <Option
            on={view.config.bluffRule === 'one'}
            disabled={!canGame}
            title="Pick one"
            desc="Caller picks one card to turn over"
            onClick={() => set({ bluffRule: 'one' })}
          />
        </div>
        </>
        )}
        {show('extras') && (
        <>
        {!land && <p className="label">Extras</p>}
        <SettingRow title="🔍 Peek power" desc="Secretly see one played card before calling">
          <Choice value={view.config.peeks > 0} options={[[false, 'No'], [true, 'Yes']]} onPick={(on) => set({ peeks: on ? 1 : 0 })} />
        </SettingRow>
        {view.config.peeks > 0 && (
          <SettingRow title="Peeks per player" desc="How many each player gets per game">
            <Choice value={view.config.peeks} options={[[1, '1'], [2, '2'], [3, '3']]} onPick={(n) => set({ peeks: n })} />
          </SettingRow>
        )}
        <SettingRow title="🔒 Card Shield" desc={`Lock a play of up to ${SHIELD_MAX_CARDS} cards: nobody can call or peek it. Not on your last cards`}>
          <Choice value={view.config.shields ?? 0} options={[[0, 'Off'], [1, '1'], [2, '2'], [3, '3']]} onPick={(n) => set({ shields: n })} />
        </SettingRow>
        {isHost && coinsOn && stake > 0 && (
          <SettingRow title="🎲 Bet your call" desc="Bet coins on your Bluff calls">
            <Choice value={view.config.bets} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ bets: on })} />
          </SettingRow>
        )}
        <SettingRow title="👥 Teams" desc="Partners play together, both must finish">
          <Choice value={view.config.teams} options={[[false, 'Off'], [true, '2 vs 2']]} onPick={(on) => set({ teams: on })} />
        </SettingRow>
        <SettingRow title="🤡 Saza for the loser" desc="The last player wears a silly badge until they win a game here">
          <Choice value={view.config.saza ?? false} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ saza: on })} />
        </SettingRow>
        <SettingRow title="🤥 Lie reveal" desc="When the game ends, show the lies nobody caught">
          <Choice value={!(view.config.secretLies ?? false)} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ secretLies: !on })} />
        </SettingRow>
        {/* older servers have no house twists */}
        {view.config.kismat !== undefined && (
          <>
            <div className="setting-row stacked twist-presets">
              <div className="grow">
                <b>🎭 Twists</b>
                <span>Classic: no twists · Chaos: both on. Or set each one below</span>
              </div>
              <Choice<'classic' | 'chaos' | null>
                value={twists}
                options={[
                  ['classic', 'Classic'],
                  ['chaos', 'Chaos'],
                ]}
                onPick={(v) => set({ kismat: v === 'chaos', seedhi: v === 'chaos' })}
              />
            </div>
            <SettingRow title="🍀 Kismat card" desc="A random rank each game is wild: it backs up any claim">
              <Choice value={view.config.kismat} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ kismat: on })} />
            </SettingRow>
            <SettingRow title="🪜 Seedhi" desc="Each claim goes one rank down, stays, or goes one up. K and A wrap">
              <Choice value={view.config.seedhi ?? false} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ seedhi: on })} />
            </SettingRow>
          </>
        )}
        </>
        )}
      </section>}

      {/* shared seats: one row for every turn-based game */}
      {canGame && show('game') && <PairsRow view={view} set={set} />}

      {/* older servers have no turn timer */}
      {canGame && view.config.turnTimer !== undefined && show('extras') && (
        <section className="panel">
          <div className="setting-row stacked">
            <div className="grow">
              <b>⏰ Turn timer</b>
              <span>{`Seconds a turn. Time up: the bot brain plays for you. Miss ${TURN_TIMER.missesToAway} in a row and you're away (${TURN_TIMER.awaySec}s turns)`}</span>
            </div>
            {/* older servers have only on (30 s) or off */}
            {view.config.turnSec === undefined ? (
              <Choice value={view.config.turnTimer} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ turnTimer: on })} />
            ) : (
              <Choice<number>
                value={view.config.turnTimer ? view.config.turnSec : 0}
                options={[[0, 'Off'], ...TURN_SECONDS.map((n): [number, string] => [n, `${n}s`])]}
                onPick={(n) => set(n === 0 ? { turnTimer: false } : { turnTimer: true, turnSec: n as TurnSeconds })}
              />
            )}
          </div>
          {/* off, but this game counts for rank: every turn is timed anyway */}
          {!view.config.turnTimer && view.ranked === true && <p className="muted small">{RANKED_TIMER_TEXT}</p>}
        </section>
      )}

      {/* older servers have no voice notes; hidden while an admin has live voice off */}
      {isHost && view.config.voice !== undefined && chatOn(settings, 'voice') && show('extras') && (
        <section className="panel">
          <SettingRow title="🎧 Live voice" desc="Logged-in players in the game can talk and hear each other. Never recorded">
            <Choice value={view.config.voice} options={[[false, 'Off'], [true, 'On']]} onPick={(on) => set({ voice: on })} />
          </SettingRow>
        </section>
      )}
      {/* host only: may watchers chat and talk (not a game setting, so it changes any time) */}
      {isHost && show('extras') && <WatchTalkRow />}

      {!rang && show('help') && (
        <button className="link-btn tut-link" onClick={() => setLesson(view.config.game)}>
          {hasLearn(view.config.game) ? '▶️ See how to play, with examples' : '📘 How to play: 1-minute practice game'}
        </button>
      )}
      {show('help') && (
      <details className="panel rules" open={land || undefined}>
        <summary>{`How to play ${info.name}`}</summary>
        {plugged ? (
          <PluggedHelp view={view} />
        ) : (
          <CardRules config={view.config} />
        )}
      </details>
      )}

      {show('voice') && <VoiceSettings />}
    </>
  );
}

/** which settings tabs this player gets: the host can change everything, others read the game and help */
export function lobbyTabs(isHost: boolean, coinsOn: boolean, hasStakes: boolean, coHost = false): [LobbyTab, string][] {
  // the co-host: the game and its rules (Extras), never Stakes
  if (!isHost && coHost) return [['game', '🎲 Game'], ['extras', '✨ Extras'], ['voice', '🗣️ Voice'], ['help', '📘 Help']];
  return isHost
    ? [['game', '🎲 Game'], ...(hasStakes ? [['stakes', coinsOn ? '🪙 Stakes' : '🤖 Bots'] as [LobbyTab, string]] : []), ['extras', '✨ Extras'], ['voice', '🗣️ Voice'], ['help', '📘 Help']]
    : [['game', '🎲 Game'], ['voice', '🗣️ Voice'], ['help', '📘 Help']];
}

/** the table's settings in a few words, for the sign on the felt */
export function summaryBits(view: RoomView): string[] {
  const c = view.config;
  const fee = view.fee ?? 0;
  // the game's price first; with a stake too the sign says only what it costs, so it stays one short line
  // (and a paid choice, like Ludo's two dice: it is part of that price)
  if (fee > 0 && c.stake > 0) return [COIN_UI.gamePrice(fee), ...(paidChoices(c).length > 0 && !view.cupMatch ? pluggedSummary(view).slice(0, 1) : []), COIN_UI.stakeEach(c.stake)];
  const bits = [fee > 0 ? COIN_UI.gamePrice(fee) : c.stake > 0 ? `🪙 ${compactCoins(c.stake)} each` : view.give ? COIN_UI.gives(view.give) : '🆓 Free game'];
  if (isPlugged(c.game)) {
    bits.push(...pluggedSummary(view).slice(0, 2));
  } else if (c.game === 'rang') {
    bits.push(`🃏 ${c.rangHand ?? 7} cards`, `🂠 ${c.rangPicks ?? 1} pick${(c.rangPicks ?? 1) > 1 ? 's' : ''}`);
  } else if (c.game === 'crazy7') {
    bits.push(`🃏 ${c.handSize} cards`, `🂠 ${c.maxPicks} pick${c.maxPicks > 1 ? 's' : ''}`);
  } else {
    bits.push(c.decks === 2 ? '2 decks' : '1 deck', c.bluffRule === 'one' ? 'Pick one' : 'Show all');
  }
  // a plugged game's own summary may already say 2 vs 2
  if (c.teams && c.game !== 'crazy7' && gameInfo(c.game).teams && !bits.includes('👥 2 vs 2')) bits.push('👥 2 vs 2');
  return bits;
}

interface DrawerProps {
  isHost: boolean;
  /** the co-host changes the game and its rules here */
  coHost?: boolean;
  /** the room has a co-host (someone else): the read-only note names both */
  coHostHere?: boolean;
  tabs: [LobbyTab, string][];
  tab: LobbyTab;
  onTab: (t: LobbyTab) => void;
  /** the rank strip, shown on top of the Game tab */
  banner?: ReactNode;
  children: ReactNode;
  onClose: () => void;
}

/** landscape: settings in a glass drawer from the right; the host changes them, everyone else reads them */
export function SettingsDrawer({ isHost, coHost = false, coHostHere = false, tabs, tab, onTab, banner, children, onClose }: DrawerProps) {
  // the phone's back button closes it
  useBack(onClose);
  return (
    <div className="room-drawer-bd" onClick={onClose}>
      <aside className="room-drawer" role="dialog" aria-modal aria-label={isHost || coHost ? 'Settings' : 'Table settings'} onClick={(e) => e.stopPropagation()}>
        <header className="room-drawer-head">
          <b className="room-drawer-title">
            <Icon name="settings" size={22} className="room-drawer-icon" />
            {isHost || coHost ? 'Settings' : 'Table settings'}
          </b>
          {!isHost && !coHost && <span className="muted small">{coHostHere ? 'Only the host or the co-host can change these' : 'Only the host can change these'}</span>}
          <span className="grow" />
          {/* the panel covers the dock's own pill */}
          <OpenOther place="pill" />
          <button type="button" className="room-drawer-close" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </header>
        <nav className="lobby-tabs" role="tablist" aria-label="Lobby sections">
          {tabs.map(([t, label]) => (
            <button key={t} type="button" role="tab" className={cx('lobby-tab', t === tab && 'on')} aria-selected={t === tab} onClick={() => onTab(t)}>
              {label}
            </button>
          ))}
        </nav>
        {/* a new tab starts at its top */}
        <div key={tab} className="lobby-scroll">
          {tab === 'game' && banner}
          {children}
        </div>
      </aside>
    </div>
  );
}
