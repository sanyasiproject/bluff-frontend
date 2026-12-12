// "New looks unlocked": after my account levels up (also across reloads: the last level seen is kept per account on this phone),
// a sheet lists the designs the new level opened, each with Use now; it waits while I'm in a game or another pop-up is up
import '../styles/my-looks.css';
import { useEffect, useState } from 'react';
import { saveLudoLook } from '../games/ludo/looks';
import { cx } from '../lib/cards';
import { saveGameLook } from '../lib/gameLooks';
import { loadPref, savePref } from '../lib/storage';
import { GAME_LOOKS, gameInfo, gameLooksUnlocked, LUDO_LOOKS, type GameKind, type LudoLookKind } from '../types';
import { Backdrop } from './Overlays';

/** one newly unlocked design: where it goes, what it is, how to use it */
export interface Unlocked {
  key: string;
  kind: GameKind;
  slotName: string;
  name: string;
  emoji: string;
  use: () => void;
}

const LUDO_SLOT: Record<LudoLookKind, string> = { board: 'Board', goti: 'Gotis', dice: 'Dice' };

/** every design a level-up from `from` to `to` opens: the games' looks, then the Ludo looks */
export function unlockedBetween(from: number, to: number): Unlocked[] {
  const out: Unlocked[] = gameLooksUnlocked(from, to).map((u) => ({
    key: `${u.kind}.${u.slot}.${u.look.id}`,
    kind: u.kind,
    slotName: gameLookSlotName(u.kind, u.slot),
    name: u.look.name,
    emoji: u.look.emoji,
    use: () => saveGameLook(u.kind, u.slot, u.look.id),
  }));
  for (const k of Object.keys(LUDO_LOOKS) as LudoLookKind[])
    for (const l of LUDO_LOOKS[k])
      if (l.level > from && l.level <= to) out.push({ key: `ludo.${k}.${l.id}`, kind: 'ludo', slotName: LUDO_SLOT[k], name: l.name, emoji: l.emoji, use: () => saveLudoLook(k, l.id) });
  return out;
}

/** a slot's name, e.g. "Car" */
const gameLookSlotName = (kind: GameKind, slot: string): string => GAME_LOOKS[kind]?.find((s) => s.slot === slot)?.name ?? slot;

/** the sheet: a row per design with Use now (✓ In use once picked), and Close */
export function LooksUnlockedSheet({ level, items, onClose }: { level: number; items: Unlocked[]; onClose: () => void }) {
  const [used, setUsed] = useState<Set<string>>(() => new Set());
  return (
    <Backdrop center onClose={onClose} panel="ml-unlocked">
      <h3>🎉 New looks unlocked</h3>
      <p className="ml-intro">
        <b className="ml-level">{`Level ${level}`}</b>
        <span>Everyone at your table sees the look you pick.</span>
      </p>
      <ul className="ml-new">
        {items.map((u) => {
          const g = gameInfo(u.kind);
          const on = used.has(u.key);
          return (
            <li key={u.key}>
              <span className="ml-emoji" aria-hidden>
                {u.emoji}
              </span>
              <span className="ml-new-text">
                <b>{u.name}</b>
                <small>
                  {g.emoji} {g.name} · {u.slotName}
                </small>
              </span>
              <button
                type="button"
                className={cx('btn small', on ? 'ghost' : 'primary')}
                disabled={on}
                onClick={() => {
                  u.use();
                  setUsed((s) => new Set(s).add(u.key));
                }}
              >
                {on ? '✓ In use' : 'Use now'}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="muted small">Change them any time in Profile → Looks → My looks.</p>
      <button className="btn block" onClick={onClose}>
        Close
      </button>
    </Backdrop>
  );
}

/** watches my level and opens the sheet once it went up; `hold` while in a game or under another pop-up */
export function LooksUnlockedPopup({ userId, level, hold }: { userId: string | null; level: number | null; hold: boolean }) {
  const [shown, setShown] = useState<{ from: number; to: number } | null>(null);
  const key = userId ? `looks.seenLevel.${userId}` : null;
  useEffect(() => {
    if (!key || level === null) return;
    const seen = Number(loadPref(key)) || 0;
    // first time on this phone: start counting from now, nothing to show
    if (!seen || level < seen) return void savePref(key, String(level));
    if (level === seen) return;
    // a level-up without new designs is just noted
    if (!unlockedBetween(seen, level).length) return void savePref(key, String(level));
    setShown({ from: seen, to: level });
  }, [key, level]);
  if (!shown || hold || !key) return null;
  return (
    <LooksUnlockedSheet
      level={shown.to}
      items={unlockedBetween(shown.from, shown.to)}
      onClose={() => {
        savePref(key, String(shown.to));
        setShown(null);
      }}
    />
  );
}
