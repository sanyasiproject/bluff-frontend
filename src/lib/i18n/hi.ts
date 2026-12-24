import * as cards from './hi.cards';
import * as common from './hi.common';
import * as crazy7 from './hi.crazy7';
import * as rang from './hi.rang';
import * as errors from './hi.errors';
import * as extra from './hi.extra';
import * as home from './hi.home';
import * as league from './hi.league';
import * as lobby1 from './hi.lobby1';
import * as lobby2 from './hi.lobby2';
import * as missions from './hi.missions';
import * as over from './hi.over';
import * as profile from './hi.profile';
import * as server from './hi.server';
import * as shop from './hi.shop';
import * as social from './hi.social';
import * as table from './hi.table';
import * as titles from './hi.titles';
import * as land from './hi.land';
import * as landHome from './hi.landHome';
import * as landLobby from './hi.landLobby';
import * as landPages from './hi.landPages';
import * as landPages2 from './hi.landPages2';
import * as landOverlays from './hi.landOverlays';
import * as landTable from './hi.landTable';
import * as landC7 from './hi.landC7';
import * as landRang from './hi.landRang';
import * as ludo from './hi.ludo';
import * as games2 from './hi.games2';
import * as fruitSpikes from './hi.fruitSpikes';
import * as dartsDots from './hi.dartsDots';
import * as newGames from './hi.newGames';
import * as gridGames from './hi.gridGames';
import * as sikka from './hi.sikka';
import * as goti from './hi.goti';
import * as kanche from './hi.kanche';
import * as bingo from './hi.bingo';
import * as nava from './hi.nava';
import * as rasta from './hi.rasta';
import * as ank from './hi.ank';
import * as tapu from './hi.tapu';
import * as sprint from './hi.sprint';
import * as nimHi from './hi.nim';
import * as wythoffHi from './hi.wythoff';
import * as fibnimHi from './hi.fibnim';
import * as grundyHi from './hi.grundy';
import * as staircaseHi from './hi.staircase';
import * as coinrowHi from './hi.coinrow';
import * as stonerowHi from './hi.stonerow';
import * as chompHi from './hi.chomp';
import * as domineeringHi from './hi.domineering';
import * as aainaHi from './hi.aaina';
import * as khazanaHi from './hi.khazana';
import * as barsaatHi from './hi.barsaat';
import * as haddHi from './hi.hadd';
import * as hawaHi from './hi.hawa';
import * as jhoomarHi from './hi.jhoomar';
import * as khotasikkaHi from './hi.khotasikka';
import * as bandarHi from './hi.bandar';
import * as mirchiHi from './hi.mirchi';
import * as raatbazaarHi from './hi.raatbazaar';
import * as hissaHi from './hi.hissa';
import * as imliHi from './hi.imli';
import * as dhoopHi from './hi.dhoop';
import * as melaHi from './hi.mela';
import * as looks from './hi.looks';
import * as darts from './hi.darts';
import * as support from './hi.support';
import * as chess from './hi.chess';
import * as chessRules from './hi.chessRules';
import * as fairplay from './hi.fairplay';
import * as adminStats from './hi.adminStats';
import * as adminOps from './hi.adminOps';
import * as adminRooms from './hi.adminRooms';
import * as offline from './hi.offline';
import * as privateRooms from './hi.private';
import * as bring from './hi.bring';
import * as coins from './hi.coins';
import * as fun from './hi.fun';
import * as funLayer from './hi.funLayer';
import * as funOffer from './hi.funOffer';
import * as funHard from './hi.funHard';
import * as funDice from './hi.funDice';
import * as handoff from './hi.handoff';
import * as hubFilter from './hi.hubfilter';
import * as usage from './hi.usage';
import * as rank from './hi.rank';
import * as learn from './hi.learn';
import * as learnChess from './hi.learn.chess';
import * as learnHadd from './hi.learn.hadd';
import * as learnHawa from './hi.learn.hawa';
import * as learnJhoomar from './hi.learn.jhoomar';
import * as cups from './hi.cups';
import * as cupsCreate from './hi.cupsCreate';
import * as cupsHub from './hi.cupsHub';
import * as cupsEntry from './hi.cupsEntry';
import * as cupsOpen from './hi.cupsOpen';
import * as cupsBracket from './hi.cupsBracket';
import * as cupsCase from './hi.cupsCase';
import * as cupsPrize from './hi.cupsPrize';
import * as cupsSample from './hi.cupsSample';
import * as cupsVoice from './hi.cupsVoice';
import * as splitLines from './hi.splitLines';
import * as gifts from './hi.gifts';
import * as history from './hi.history';
import * as wideFix from './hi.wideFix';
import * as account from './hi.account';
import * as pairsHi from './hi.pairs';
import * as eight from './hi.eight';
import * as eight1 from './hi.eight1';
import * as eight2 from './hi.eight2';
import * as eight3 from './hi.eight3';
import * as eight4 from './hi.eight4';
import type { Dict, Pattern } from './types';

// later files win on the same exact line
const dicts: Dict[] = [eight.D, eight1.D, eight2.D, eight3.D, eight4.D, looks.D, darts.D, support.D, account.D, wideFix.D, bingo.D, nava.D, rasta.D, ank.D, tapu.D, sprint.D, kanche.D, goti.D, sikka.D, history.D, gifts.D, privateRooms.D, offline.D, adminStats.D, adminOps.D, adminRooms.D, gridGames.D, newGames.D, chess.D, chessRules.D, common.D, fruitSpikes.D, dartsDots.D, cards.D, titles.D, home.D, lobby1.D, lobby2.D, table.D, over.D, crazy7.D, rang.D, profile.D, social.D, missions.D, shop.D, league.D, extra.D, land.D, landHome.D, landLobby.D, landPages.D, landPages2.D, landOverlays.D, landTable.D, landC7.D, landRang.D, games2.D, ludo.D, errors.D, fairplay.D, splitLines.D, bring.D, cups.D, cupsCreate.D, cupsHub.D, cupsOpen.D, cupsBracket.D, cupsCase.D, cupsPrize.D, cupsSample.D, cupsVoice.D, nimHi.D, wythoffHi.D, fibnimHi.D, grundyHi.D, staircaseHi.D, coinrowHi.D, stonerowHi.D, chompHi.D, domineeringHi.D, aainaHi.D, khazanaHi.D, barsaatHi.D, haddHi.D, hawaHi.D, jhoomarHi.D, khotasikkaHi.D, bandarHi.D, mirchiHi.D, raatbazaarHi.D, hissaHi.D, imliHi.D, dhoopHi.D, melaHi.D, pairsHi.D, coins.D, cupsEntry.D, fun.D, funLayer.D, funOffer.D, funHard.D, funDice.D, handoff.D, hubFilter.D, usage.D, rank.D, learn.D, learnChess.D, learnHadd.D, learnHawa.D, learnJhoomar.D];

export const HI_DICT = new Map<string, string>(dicts.flatMap((d) => Object.entries(d)));

// specific screens first, the server's broad lines last
export const HI_PATTERNS: Pattern[] = [
  // prices, before the lobby's broad "Start · …" and coin lines
  ...coins.P,
  ...fun.P,
  ...funLayer.P,
  ...funOffer.P,
  ...funHard.P,
  ...funDice.P,
  ...handoff.P,
  ...hubFilter.P,
  ...usage.P,
  ...rank.P,
  ...learn.P,
  ...learnChess.P,
  ...learnHadd.P,
  ...learnHawa.P,
  ...learnJhoomar.P,
  ...cupsEntry.P,
  ...account.P,
  ...pairsHi.P,
  ...wideFix.P,
  ...history.P,
  ...gifts.P,
  ...adminOps.P,
  ...adminRooms.P,
  ...offline.P,
  ...privateRooms.P,
  // cups: the wizard's and the hub's own lines before the shared cup lines
  ...bring.P,
  ...cupsOpen.P,
  ...cupsCreate.P,
  ...cupsHub.P,
  ...cupsBracket.P,
  ...cupsCase.P,
  ...cupsPrize.P,
  ...cupsSample.P,
  ...cupsVoice.P,
  ...cups.P,
  ...fairplay.P,
  ...chess.P,
  ...chessRules.P,
  ...cards.P,
  ...table.P,
  // before Crazy 7's, whose card patterns would match Rang's lines first
  ...rang.P,
  ...ludo.P,
  ...games2.P,
  ...fruitSpikes.P,
  ...darts.P,
  ...dartsDots.P,
  ...gridGames.P,
  ...sikka.P,
  ...goti.P,
  ...kanche.P,
  ...bingo.P,
  ...nava.P,
  ...rasta.P,
  ...ank.P,
  ...tapu.P,
  ...sprint.P,
  ...nimHi.P,
  ...wythoffHi.P,
  ...fibnimHi.P,
  ...grundyHi.P,
  ...staircaseHi.P,
  ...coinrowHi.P,
  ...stonerowHi.P,
  ...chompHi.P,
  ...domineeringHi.P,
  ...aainaHi.P,
  ...khazanaHi.P,
  ...barsaatHi.P,
  ...haddHi.P,
  ...hawaHi.P,
  ...jhoomarHi.P,
  ...khotasikkaHi.P,
  ...bandarHi.P,
  ...mirchiHi.P,
  ...raatbazaarHi.P,
  ...hissaHi.P,
  ...imliHi.P,
  ...dhoopHi.P,
  ...melaHi.P,
  ...looks.P,
  ...support.P,
  ...newGames.P,
  // after the chess and grid lines, whose "You are White" / "You are X" win
  ...splitLines.P,
  ...crazy7.P,
  ...over.P,
  ...lobby2.P,
  ...profile.P,
  ...social.P,
  ...missions.P,
  ...shop.P,
  ...league.P,
  ...home.P,
  ...titles.P,
  ...extra.P,
  ...errors.P,
  ...server.P,
  ...eight.P,
  ...eight1.P,
  ...eight2.P,
  ...eight3.P,
  ...eight4.P,
];
