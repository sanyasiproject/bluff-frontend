// Wide: the rail cards, banners and end lines of the coin-pile games' 3–4 player formats (teams, knockout: round winners finish with 🏆, misère knock-outs ❌)
import { useEffect, useRef, type ReactNode } from 'react';
import { placeLabel } from '../../lib/cards';
import { MEDALS } from '../../lib/common';
import type { RoomView } from '../../types';
import { TEAM_MARKS, TEAM_NAMES } from './sides';
import { mindSfx } from './sounds';
import type { Mind, MindCore } from './useMind';

/** a rail card's big number, its label and the row under it; `place` once the game is over */
export function seatParts(m: Mind, id: string, place: number): { big: ReactNode; bigKey: string | number; label: ReactNode; extra: ReactNode } {
  const s = m.sides;
  const t = s.teamOf(id);
  const partner = id === s.myPartner ? <span className="mk-partner">🤝 Partner</span> : null;
  if (place) {
    const label = place === 1 ? 'winner' : s.ko && s.hasLeft(id) ? 'Left the game' : s.knocked(id) ? s.outText(id) : s.finished(id) ? `Won round ${s.wonRound(id)}` : placeLabel(place);
    return { big: MEDALS[place - 1], bigKey: `p${place}`, label, extra: t === null ? null : <span className="mk-team-tag">{`Team ${TEAM_MARKS[t]}`}</span> };
  }
  // a mark instead of a number: a little smaller than the digits
  const mark = (e: string) => <i className="mk-big-mark">{e}</i>;
  if (t !== null) return { big: mark(TEAM_MARKS[t]), bigKey: `t${t}`, label: TEAM_NAMES[t], extra: partner };
  // knockout: a round winner done with 🏆 and their place, a leaver, a misère knock-out, or still playing
  if (s.ko) {
    if (s.hasLeft(id)) return { big: mark('👋'), bigKey: 'left', label: 'Left the game', extra: null };
    if (s.finished(id)) return { big: mark('🏆'), bigKey: 'won', label: s.wonText(id), extra: null };
    if (s.isOut(id)) return { big: mark('❌'), bigKey: 'out', label: s.outText(id), extra: null };
    return { big: mark('✅'), bigKey: 'in', label: 'Still in', extra: null };
  }
  const n = m.turnsOf(id);
  return { big: n, bigKey: n, label: n === 1 ? 'turn' : 'turns', extra: null };
}

/** the end banner: my team, the winning team, or the last one in */
export function winBanner(view: RoomView, g: MindCore, m: Mind, winLine: string): { text: string; sub?: string; tone: 'gold' | 'info' } {
  const s = m.sides;
  const iWon = s.won(view.meId);
  if (s.teams) {
    const t = s.teamOf(g.winnerIds[0] ?? g.winner) ?? 0;
    const partner = s.myPartner;
    if (iWon) return { text: 'Your team wins! 🏆', sub: partner ? `🤝 ${m.name(partner)}` : undefined, tone: 'gold' };
    return { text: `Team ${TEAM_MARKS[t]} wins`, sub: g.winnerIds.map((id) => m.name(id)).join(' & '), tone: 'info' };
  }
  const w = g.winnerIds[0] ?? g.winner;
  const sub = s.ko ? (s.misere ? 'Last one in' : 'Won round 1') : winLine;
  return iWon ? { text: 'You win! 🏆', sub, tone: 'gold' } : { text: `${m.name(w)} wins`, sub, tone: 'info' };
}

/** knockout: a round won (misère: someone out), a fresh deal; teams: my partner left */
export function useSideBanners(view: RoomView, g: MindCore, m: Mind) {
  const s = m.sides;
  const outs = useRef(g.out.length);
  useEffect(() => {
    const before = outs.current;
    outs.current = g.out.length;
    if (g.out.length <= before || s.done) return;
    const id = g.out[g.out.length - 1];
    if (s.teams && id === s.myPartner) {
      m.show({ text: 'Your partner left', sub: 'You play on for the team', tone: 'info' }, 200, 2200);
      return;
    }
    if (!s.ko || s.hasLeft(id) || view.leftPlayers.some((p) => p.id === id)) return;
    if (s.finished(id)) {
      const r = s.wonRound(id);
      const place = placeLabel(s.placeOf(id));
      m.tm.later(() => mindSfx.win(), 350);
      if (id === view.meId) m.show({ text: `You win round ${r} 🏆`, sub: `Finished ${place} · watch the rest`, tone: 'gold' }, 450, 1700);
      else m.show({ text: `${m.name(id)} wins round ${r} 🏆 · ${place}`, sub: `${s.inCount} players still in`, tone: 'info' }, 450, 1500);
      return;
    }
    m.tm.later(() => mindSfx.out(), 350);
    if (id === view.meId) m.show({ text: "You're out ❌", sub: `${s.outText(id)} · watch the rest`, tone: 'red' }, 450, 1700);
    else m.show({ text: `${m.name(id)} is out ❌`, sub: s.outText(id), tone: 'info' }, 450, 1500);
  }, [g.out.length]);

  const round = useRef(g.round);
  useEffect(() => {
    const before = round.current;
    round.current = g.round;
    if (g.round <= before || s.done) return;
    mindSfx.deal();
    m.show({ text: `Round ${g.round} · fresh piles`, sub: m.myTurn ? 'You go first' : `${s.inCount} players still in`, tone: 'gold' }, 120, 1700);
  }, [g.round]);
}

/** the "how it's going" lines for the info panel */
export function sideInfo(view: RoomView, m: Mind): string[] {
  const s = m.sides;
  if (s.teams && s.myTeam !== null) return [`${TEAM_MARKS[s.myTeam]} ${TEAM_NAMES[s.myTeam]}`, ...(s.myPartner ? [`🤝 Partner: ${m.name(s.myPartner)}`] : [])];
  if (s.ko) {
    const me = view.meId;
    const mine = s.finished(me) ? [`🏆 You won round ${s.wonRound(me)} · ${placeLabel(s.placeOf(me))}`] : s.knocked(me) ? [`❌ You're out · ${s.outText(me)}`] : [];
    return [`🔄 Round ${s.round} · ${s.inCount} players still in`, ...mine];
  }
  return [];
}
