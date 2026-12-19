// Dev only (?fibnimPreview=1|mid|them|over): Fibonacci Nim on a fake room against a random bot
// 3–4 players: ?fibnimPreview=teams|teamsover|knockout|komid|koover, or &format= beside a mode
import type { FibNimMoveInput, FibNimView } from '../../types';
import { baseMode, between, MindPreview, nextOf, previewMode, previewSides } from '../mindkit/preview';
import { FibNimTable } from './FibNimTable';

function apply(v: FibNimView, who: string, m: FibNimMoveInput): FibNimView | null {
  if (v.turnId !== who || m.count < 1 || m.count > v.maxTake) return null;
  const coins = v.coins - m.count;
  const next = { ...v, coins, lastTake: m.count, maxTake: Math.min(coins, 2 * m.count), last: { seq: (v.last?.seq ?? 0) + 1, playerId: who, auto: false, count: m.count } };
  return nextOf(next, who, coins === 0);
}

const bot = (v: FibNimView): FibNimMoveInput => ({ type: 'take', count: 1 + Math.floor(Math.random() * Math.min(v.maxTake, 4)) });

export function FibNimPreview() {
  const raw = previewMode('fibnimPreview');
  const mode = baseMode(raw);
  const coins = 47;
  const start: FibNimView = { ...previewSides(raw), turnId: mode === 'them' ? 'b1' : 'me', coins, maxTake: coins - 1, lastTake: null, last: null, moves: 0, winner: null, places: {} };
  return (
    <MindPreview
      kind="fibnim"
      opts={{ coins: 'big' }}
      start={start}
      apply={apply}
      bot={bot}
      wrap={(fibnim) => ({ kind: 'fibnim', fibnim })}
      unwrap={(pm) => (pm.kind === 'fibnim' ? pm.move : null)}
      Table={FibNimTable}
      warm={mode === 'over' ? 999 : mode === 'mid' ? 3 : 0}
      deal={() => {
        const n = between(20, 40);
        return { coins: n, maxTake: n - 1, lastTake: null };
      }}
    />
  );
}
