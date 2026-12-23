// Dev only: paid extras in the Bomb Pass, Darts and Sea Battle previews (&extra=1; =short too few coins; =guest not logged in; &price=…): a fake price, my coins and the room the offer reads
import { useEffect, useMemo, type ReactNode } from 'react';
import { setMyCoins } from '../../coins/wallet';
import { RoomCtx } from '../../components/RoomVote';
import { startSettings } from '../../lib/settings';
import { socket } from '../../lib/socket';
import { COIN_RULES, SETTINGS_EVENT, type ExtraOffer, type GameExtra, type RoomView } from '../../types';
import type { Actions } from '../../useBluff';

const extra = () => new URLSearchParams(location.search).get('extra');
/** &extra is in the address */
export const selling = () => extra() !== null;
const priceOf = (kind: GameExtra) => Number(new URLSearchParams(location.search).get('price') ?? COIN_RULES[kind]);

/** the fake server's price and my coins; `kind`: what this game sells */
export function useSale(kind: GameExtra) {
  useEffect(() => {
    if (!selling()) return;
    startSettings();
    const settings = { games: {}, maintenance: { on: false }, coins: { games: {}, emoji: 0, ready: 0, typed: 0, cupEntryMax: 0, guestsFree: false, [kind]: priceOf(kind) } };
    socket.listeners(SETTINGS_EVENT).forEach((fn) => fn(settings));
    setMyCoins(extra() === 'guest' ? null : extra() === 'short' ? 120 : 12_500);
  }, []);
}

/** the room round the table: its offer for me, and buying it (a short wait, like the server's answer) */
export function SaleRoom({ view, offer, onBuy, actions, children }: { view: RoomView; offer: ExtraOffer | null; onBuy: () => void; actions: Actions; children: ReactNode }) {
  const room = useMemo(() => {
    const buyExtra = async () => {
      await new Promise((done) => window.setTimeout(done, 250));
      // the answer comes a moment before the next view
      window.setTimeout(onBuy, 300);
      return true as const;
    };
    return { view: offer ? { ...view, extra: offer } : view, actions: new Proxy(actions, { get: (t, k) => (k === 'buyExtra' ? buyExtra : t[k as keyof Actions]) }) };
  }, [view, offer, actions]);
  return <RoomCtx.Provider value={room}>{children}</RoomCtx.Provider>;
}
