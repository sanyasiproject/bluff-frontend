// Dev only (?nimPreview=1|mid|them|loses|last|over): Nim on a fake room against a random bot
// 3–4 players: ?nimPreview=teams|teamsover|knockout|komid|koover, or &format= beside a mode (?nimPreview=loses&format=knockout)
import type { NimMoveInput, NimView } from '../../types';
import { baseMode, between, MindPreview, nextOf, pick, previewMode, previewSides } from '../mindkit/preview';
import { NimTable } from './NimTable';

function apply(v: NimView, who: string, m: NimMoveInput): NimView | null {
  const max = Math.min(v.piles[m.pile] ?? 0, v.maxTake ?? Infinity);
  if (v.turnId !== who || m.count < 1 || m.count > max) return null;
  const piles = v.piles.map((n, i) => (i === m.pile ? n - m.count : n));
  const next = { ...v, piles, last: { seq: (v.last?.seq ?? 0) + 1, playerId: who, auto: false, pile: m.pile, count: m.count } };
  return nextOf(next, who, piles.every((n) => n === 0), v.lastWins);
}

function bot(v: NimView): NimMoveInput {
  const pile = pick(v.piles.flatMap((n, i) => (n > 0 ? [i] : [])));
  const max = Math.min(v.piles[pile], v.maxTake ?? Infinity);
  return { type: 'take', pile, count: 1 + Math.floor(Math.random() * max) };
}

export function NimPreview() {
  const raw = previewMode('nimPreview');
  const mode = baseMode(raw);
  const loses = mode === 'loses';
  const start: NimView = {
    ...previewSides(raw),
    turnId: mode === 'them' ? 'b1' : 'me',
    piles: mode === 'last' ? [0, 2, 0] : loses ? [3, 5, 7, 4] : [7, 12, 4, 9, 0],
    maxTake: loses ? 3 : null,
    lastWins: !loses,
    last: null,
    moves: 0,
    winner: null,
    places: {},
  };
  return (
    <MindPreview
      kind="nim"
      opts={{ piles: start.piles.length, take: start.maxTake ?? 0, last: loses ? 'loses' : 'wins' }}
      start={start}
      apply={apply}
      bot={bot}
      wrap={(nim) => ({ kind: 'nim', nim })}
      unwrap={(pm) => (pm.kind === 'nim' ? pm.move : null)}
      Table={NimTable}
      warm={mode === 'over' ? 999 : mode === 'mid' ? 5 : 0}
      deal={() => ({ piles: start.piles.map(() => between(1, loses ? 7 : 12)) })}
    />
  );
}
