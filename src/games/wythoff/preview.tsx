// Dev only (?wythoffPreview=1|mid|them|over): Wythoff on a fake room against a random bot
// 3–4 players: ?wythoffPreview=teams|teamsover|knockout|komid|koover, or &format= beside a mode
import type { WythoffMoveInput, WythoffView } from '../../types';
import { baseMode, between, MindPreview, nextOf, pick, previewMode, previewSides } from '../mindkit/preview';
import { WythoffTable } from './WythoffTable';

function apply(v: WythoffView, who: string, m: WythoffMoveInput): WythoffView | null {
  const [a, b] = v.piles;
  const max = m.from === 'a' ? a : m.from === 'b' ? b : Math.min(a, b);
  if (v.turnId !== who || m.count < 1 || m.count > max) return null;
  const piles: [number, number] = [m.from === 'b' ? a : a - m.count, m.from === 'a' ? b : b - m.count];
  const next = { ...v, piles, last: { seq: (v.last?.seq ?? 0) + 1, playerId: who, auto: false, from: m.from, count: m.count } };
  return nextOf(next, who, piles[0] === 0 && piles[1] === 0);
}

function bot(v: WythoffView): WythoffMoveInput {
  const [a, b] = v.piles;
  const from = pick<WythoffMoveInput['from']>([...(a ? ['a' as const] : []), ...(b ? ['b' as const] : []), ...(a && b ? ['both' as const] : [])]);
  const max = from === 'a' ? a : from === 'b' ? b : Math.min(a, b);
  return { type: 'take', from, count: 1 + Math.floor(Math.random() * Math.min(max, 4)) };
}

export function WythoffPreview() {
  const raw = previewMode('wythoffPreview');
  const mode = baseMode(raw);
  const sides = previewSides(raw);
  const start: WythoffView = { ...sides, turnId: mode === 'them' ? 'b1' : 'me', piles: [14, 23], last: null, moves: 0, winner: null, places: {} };
  return (
    <MindPreview
      kind="wythoff"
      opts={{ size: 'big' }}
      start={start}
      apply={apply}
      bot={bot}
      wrap={(wythoff) => ({ kind: 'wythoff', wythoff })}
      unwrap={(pm) => (pm.kind === 'wythoff' ? pm.move : null)}
      Table={WythoffTable}
      warm={mode === 'over' ? 999 : mode === 'mid' ? 4 : 0}
      deal={() => ({ piles: [between(6, 18), between(9, 24)] as [number, number] })}
    />
  );
}
