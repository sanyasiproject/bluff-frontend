// Dev only (?looksPreview=page|lobby|unlock&level=9&from=3&game=sprint): Profile → Looks' game list, the lobby's My look sheet and the "New looks unlocked" pop-up on fake data
import { useState } from 'react';
import type { GameKind } from '../types';
import type { Auth } from '../useAuth';
import { unlockedBetween, LooksUnlockedSheet } from './LooksUnlocked';
import { GameLooksList } from './GameLooksList';
import { MyLookSheet } from './MyLooks';

/** a guest: the list then shows the free designs' line too (tiles follow &level) */
const guestAuth = new Proxy({ user: null, token: null, checking: false } as Record<string, unknown>, {
  get: (t, k: string) => (k in t ? t[k] : async () => null),
}) as unknown as Auth;

export function LooksPreview() {
  const q = new URLSearchParams(location.search);
  const what = q.get('looksPreview') || 'page';
  const level = Math.max(1, Number(q.get('level') ?? 9) || 9);
  const from = Math.max(1, Number(q.get('from') ?? level - 5) || 1);
  const game = (q.get('game') || 'sprint') as GameKind;
  const [open, setOpen] = useState(true);
  const again = (
    <button className="btn" style={{ margin: 16 }} onClick={() => setOpen(true)}>
      Open again
    </button>
  );
  if (!open) return <main className="screen center-screen">{again}</main>;
  if (what === 'lobby') return <MyLookSheet kind={game} level={level} guest={q.get('guest') === '1'} onClose={() => setOpen(false)} />;
  if (what === 'unlock') return <LooksUnlockedSheet level={level} items={unlockedBetween(from, level)} onClose={() => setOpen(false)} />;
  // the Looks tab's middle, in a page-wide scrolling column
  return (
    <main className="screen ml-preview">
      <GameLooksList auth={guestAuth} level={level} />
    </main>
  );
}
