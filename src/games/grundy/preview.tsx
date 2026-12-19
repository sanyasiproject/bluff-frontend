// Dev only (?grundyPreview=1|few|mid|them|over): Grundy Split on a fake room against a random bot
// 3–4 players: ?grundyPreview=teams|teamsover|knockout|komid|koover, or &format= beside a mode
import type { GrundyMoveInput, GrundyView } from '../../types';
import { baseMode, between, MindPreview, nextOf, pick, previewMode, previewSides } from '../mindkit/preview';
import { GrundyTable } from './GrundyTable';

function apply(v: GrundyView, who: string, m: GrundyMoveInput): GrundyView | null {
  const size = v.piles[m.pile] ?? 0;
  if (v.turnId !== who || size < 3 || m.take < 1 || m.take >= size || m.take * 2 === size) return null;
  const piles = [...v.piles];
  piles.splice(m.pile, 1, m.take, size - m.take);
  const next = { ...v, piles, last: { seq: (v.last?.seq ?? 0) + 1, playerId: who, auto: false, pile: m.pile, a: m.take, b: size - m.take } };
  return nextOf(next, who, !piles.some((n) => n >= 3));
}

function bot(v: GrundyView): GrundyMoveInput {
  const pile = pick(v.piles.flatMap((n, i) => (n >= 3 ? [i] : [])));
  const size = v.piles[pile];
  const takes = Array.from({ length: size - 1 }, (_, i) => i + 1).filter((t) => t * 2 !== size);
  return { type: 'split', pile, take: pick(takes) };
}

export function GrundyPreview() {
  const raw = previewMode('grundyPreview');
  const mode = baseMode(raw);
  const start: GrundyView = { ...previewSides(raw), turnId: mode === 'them' ? 'b1' : 'me', piles: mode === 'few' ? [5, 7, 4] : [18], last: null, moves: 0, winner: null, places: {} };
  return (
    <MindPreview
      kind="grundy"
      opts={{ start: mode === 'few' ? 'few' : 'one', size: 'medium' }}
      start={start}
      apply={apply}
      bot={bot}
      wrap={(grundy) => ({ kind: 'grundy', grundy })}
      unwrap={(pm) => (pm.kind === 'grundy' ? pm.move : null)}
      Table={GrundyTable}
      warm={mode === 'over' ? 999 : mode === 'mid' ? 5 : 0}
      deal={() => ({ piles: mode === 'few' ? [between(4, 8), between(5, 9), between(3, 7)] : [between(12, 18)] })}
    />
  );
}
