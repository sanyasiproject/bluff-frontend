// Profile → Looks: every game in catalog order as a fold row (emoji, name, the designs in use, chevron) that opens in place:
// GAME_LOOKS games their tiles (Chess also its board and piece set on my screen), Ludo and Saanp Seedhi the Ludo looks,
// and one row for Bluff · Crazy 7 · Rang with the table and card back picker
import '../styles/my-looks.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChessLookRows } from '../games/chess/ChessLookRows';
import { LudoLookRows } from '../games/ludo/LudoLooks';
import { useLudoLooks } from '../games/ludo/looks';
import { cx } from '../lib/cards';
import { useGameLook } from '../lib/gameLooks';
import { BACKS, currentLook, TABLES } from '../lib/look';
import { reducedMotion } from '../lib/motion';
import { GAME_CATALOG, GAME_LOOKS, gameInfo, LUDO_LOOKS, type GameKind, type LudoLookKind } from '../types';
import type { Auth } from '../useAuth';
import { LookPicker } from './LookPicker';
import { LookTiles } from './MyLooks';

const LUDO_KINDS: readonly GameKind[] = ['ludo', 'snakes'];
const CARD_KINDS: readonly GameKind[] = ['bluff', 'crazy7', 'rang'];
/** the card games share one row */
const CARDS = 'cards';

/** one fold row; open, it scrolls itself into view */
function Row({ emoji, name, sub, picks, open, onToggle, children }: { emoji: string; name: string; sub?: string; picks: ReactNode; open: boolean; onToggle: () => void; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (open) ref.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [open]);
  return (
    <section ref={ref} className={cx('ml-row', open && 'open')}>
      <button type="button" className="ml-row-head" aria-expanded={open} onClick={onToggle}>
        <span className="ml-row-emoji" aria-hidden>
          {emoji}
        </span>
        <span className="ml-row-name">
          <b>{name}</b>
          {sub && <small>{sub}</small>}
        </span>
        <span className="ml-row-picks" aria-hidden>
          {picks}
        </span>
        <i className="ml-chev" aria-hidden>
          ▾
        </i>
      </button>
      {open && <div className="ml-row-body">{children}</div>}
    </section>
  );
}

type RowProps = { level: number; open: boolean; onToggle: () => void };

/** a GAME_LOOKS game: my picks' emoji on the row, its tiles inside (Chess adds the board and piece set only I see) */
function GameRow({ kind, level, open, onToggle }: RowProps & { kind: GameKind }) {
  const g = gameInfo(kind);
  const picks = useGameLook(kind, level);
  const icons = (GAME_LOOKS[kind] ?? []).map((s) => s.looks.find((l) => l.id === picks[s.slot])?.emoji).join(' ');
  return (
    <Row emoji={g.emoji} name={g.name} picks={icons} open={open} onToggle={onToggle}>
      <LookTiles kind={kind} level={level} />
      {kind === 'chess' && (
        <>
          <p className="ml-sub">Only you see these</p>
          <ChessLookRows />
        </>
      )}
    </Row>
  );
}

/** Ludo and Saanp Seedhi: the Ludo looks */
function LudoRow({ kind, level, open, onToggle }: RowProps & { kind: GameKind }) {
  const g = gameInfo(kind);
  const looks = useLudoLooks(level);
  const icons = (Object.keys(LUDO_LOOKS) as LudoLookKind[]).map((k) => LUDO_LOOKS[k].find((l) => l.id === looks[k])?.emoji).join(' ');
  return (
    <Row emoji={g.emoji} name={g.name} picks={icons} open={open} onToggle={onToggle}>
      <LudoLookRows level={level} />
    </Row>
  );
}

/** Bluff, Crazy 7 and Rang in one row: the table and card back (saved on the account) */
function CardsRow({ auth, level, open, onToggle }: RowProps & { auth: Auth }) {
  const u = auth.user;
  const pick = currentLook(level, u?.tableTheme ?? null, u?.cardBack ?? null);
  const icons = `${TABLES.find((t) => t.id === pick.table)?.emoji ?? ''} ${BACKS.find((b) => b.id === pick.back)?.emoji ?? ''}`;
  return (
    <Row emoji="🃏" name={CARD_KINDS.map((k) => gameInfo(k).name).join(' · ')} sub="Table & card back" picks={icons} open={open} onToggle={onToggle}>
      {u ? <LookPicker auth={auth} bare /> : <p className="ml-guest">Log in to pick a card back and table</p>}
    </Row>
  );
}

/** the list on the Looks tab: the level note, the guest line, then a row per game in two columns when there is room */
export function GameLooksList({ auth, level }: { auth: Auth; level: number }) {
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (id: string) => () => setOpen((o) => (o === id ? null : id));
  const rows: ReactNode[] = [];
  for (const g of GAME_CATALOG) {
    const p = { level, open: open === g.kind, onToggle: toggle(g.kind) };
    if (GAME_LOOKS[g.kind]) rows.push(<GameRow key={g.kind} kind={g.kind} {...p} />);
    else if (LUDO_KINDS.includes(g.kind)) rows.push(<LudoRow key={g.kind} kind={g.kind} {...p} />);
    else if (g.kind === CARD_KINDS[0]) rows.push(<CardsRow key={CARDS} auth={auth} level={level} open={open === CARDS} onToggle={toggle(CARDS)} />);
  }
  // two columns cut in the middle, so opening a row only moves the rows under it
  const half = Math.ceil(rows.length / 2);
  return (
    <section className="ml-list">
      <p className="ml-intro">
        <span>Pick how your pieces look in each game; new designs unlock as you level up.</span>
        <b className="ml-level">{`Your level: ${level}`}</b>
      </p>
      {!auth.user && <p className="ml-guest">Log in and level up to unlock more</p>}
      <div className="ml-cols">
        <div className="ml-col">{rows.slice(0, half)}</div>
        <div className="ml-col">{rows.slice(half)}</div>
      </div>
    </section>
  );
}
