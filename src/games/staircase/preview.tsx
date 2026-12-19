// Dev only (?staircasePreview=1|mid|them|over): Staircase Nim on a fake room against a random bot
// 3–4 players: ?staircasePreview=teams|teamsover|knockout|komid|koover, or &format= beside a mode
import type { StaircaseMoveInput, StaircaseView } from '../../types';
import { baseMode, between, MindPreview, nextOf, pick, previewMode, previewSides } from '../mindkit/preview';
import { StaircaseTable } from './StaircaseTable';

function apply(v: StaircaseView, who: string, m: StaircaseMoveInput): StaircaseView | null {
  const have = v.steps[m.step - 1] ?? 0;
  if (v.turnId !== who || m.count < 1 || m.count > have) return null;
  const steps = v.steps.map((n, i) => (i === m.step - 1 ? n - m.count : i === m.step - 2 ? n + m.count : n));
  const ground = m.step === 1 ? v.ground + m.count : v.ground;
  const next = { ...v, steps, ground, last: { seq: (v.last?.seq ?? 0) + 1, playerId: who, auto: false, step: m.step, count: m.count } };
  return nextOf(next, who, steps.every((n) => n === 0));
}

function bot(v: StaircaseView): StaircaseMoveInput {
  const step = pick(v.steps.flatMap((n, i) => (n > 0 ? [i + 1] : [])));
  return { type: 'move', step, count: 1 + Math.floor(Math.random() * v.steps[step - 1]) };
}

export function StaircasePreview() {
  const raw = previewMode('staircasePreview');
  const mode = baseMode(raw);
  const start: StaircaseView = { ...previewSides(raw), turnId: mode === 'them' ? 'b1' : 'me', steps: [3, 1, 4, 2, 6, 5], ground: 0, last: null, moves: 0, winner: null, places: {} };
  return (
    <MindPreview
      kind="staircase"
      opts={{ steps: 6, coins: 'more' }}
      start={start}
      apply={apply}
      bot={bot}
      wrap={(staircase) => ({ kind: 'staircase', staircase })}
      unwrap={(pm) => (pm.kind === 'staircase' ? pm.move : null)}
      Table={StaircaseTable}
      warm={mode === 'over' ? 999 : mode === 'mid' ? 8 : 0}
      deal={() => ({ steps: start.steps.map((_, i) => between(i % 2 ? 0 : 1, 6)), ground: 0 })}
    />
  );
}
