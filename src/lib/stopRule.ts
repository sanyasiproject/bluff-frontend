// The Stop game confirm: casual tables stop with no winner; on staked and ranked tables stopping is my forfeit
// (a staked table before anyone is 1st: it ends the game for everyone and every player loses the stake)
import { COIN_UI } from '../coins/text';
import type { RoomView } from '../types';
import { formatCoins } from './coins';

export interface StopText {
  title: string;
  body: string;
  action: string;
}

const CASUAL: StopText = {
  title: 'Stop this game for everyone?',
  body: 'Nobody wins or loses and no coins move. Everyone goes back to the lobby.',
  action: 'Stop game',
};

/** a game that cost coins */
const PRICED: StopText = { ...CASUAL, body: COIN_UI.stopBody };

const STRICT: StopText = {
  title: 'Stop and forfeit?',
  body: 'On staked and ranked tables, stopping counts as your forfeit: you lose and the others play on.',
  action: 'Forfeit',
};

const endsAll = (stake: number, fee = 0): StopText => ({
  title: 'End the game for everyone?',
  body: `If you end now, ${formatCoins(stake)} coins are deducted from all players, you too. Nobody has won yet, so nobody gets them.${fee ? ` ${COIN_UI.priceBack}` : ''}`,
  action: 'End for everyone',
});

export const stopText = (view: Pick<RoomView, 'strict' | 'stopEndsAll' | 'config' | 'fee'>): StopText =>
  view.stopEndsAll ? endsAll(view.config.stake, view.fee) : view.strict ? STRICT : view.fee ? PRICED : CASUAL;
