// The Bingo table: my secret 5 × 5 card in the middle, setup or call panel beside it, player cards with their letters on the rails
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-bingo.css';
import '../../styles/land-bingo-fx.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cx } from '../../lib/cards';
import { gameLookOf } from '../../lib/gameLooks';
import { confettiAt } from '../../lib/motion';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useNow } from '../../lib/useNow';
import { useTimeouts } from '../../lib/useTimeouts';
import { BINGO_GOAL, BINGO_MAX, BINGO_WORD, bingoDoneLines, type BingoMoveInput, type BingoView, type PluggedMove } from '../../types';
import type { TableProps } from '../registry';
import { useOverReady, usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat } from '../turnkit/RailSeat';
import { BingoGrid, CALL_BOARD } from './BingoGrid';
import { BingoBurst, CallFlash } from './BingoFx';
import { BingoReveal } from './BingoReveal';
import { CallPanel, SetupPanel } from './BingoSide';
import { litLetters, nextNumber, placedCount, railCorners, toLocal } from './lib';
import { bingoSfx } from './sounds';

/** one look for every seat (Bingo seats up to 5) */
const SEAT_COL = '#ff6fa8';
/** podium steps: gold, silver, bronze, then violet */
const PLACE_COL = ['#ffc83d', '#cfd8e6', '#e0995a'];
const placeCol = (place: number) => PLACE_COL[place - 1] ?? '#9b7bff';
const EMPTY: number[] = Array<number>(BINGO_MAX).fill(0);

export function BingoTable(props: TableProps) {
  const bv = props.view.plugged?.kind === 'bingo' ? props.view.plugged.bingo : null;
  if (!bv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Setting up the Bingo cards…</p>
      </main>
    );
  }
  return <BingoInner {...props} bv={bv} />;
}

/** a seat's letters, lit up to its line count */
function Letters({ lines }: { lines: number }) {
  return (
    <span className="bg-seat-word" data-no-translate aria-label={`${Math.min(lines, 5)} of 5 letters lit`}>
      {BINGO_WORD.split('').map((ch, i) => (
        <i key={i} className={cx(i < lines && 'on')}>
          {ch}
        </i>
      ))}
    </span>
  );
}

function BingoInner({ view, actions, bubbles, auth, notes = [], bv }: TableProps & { bv: BingoView }) {
  const order = useSeatOrder(view, bv.seats);
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, cornerOf, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const overReady = useOverReady(view);
  const gotAt = useMemo(() => Date.now(), [bv]);
  const now = useNow(250);
  const local = (t: number | null | undefined) => toLocal(t, gotAt, bv.now);
  const setup = bv.phase === 'setup';
  const watching = !me || !bv.mine;
  // my marker on my own card (only I see it)
  const marker = gameLookOf(view.players, 'bingo', view.meId).marker;
  const iAmReady = !!bv.ready[view.meId];
  const myTurn = playing && bv.phase === 'play' && bv.turnId === view.meId && !!me;
  const called = useMemo(() => new Set(bv.called), [bv.called]);
  const people = [...view.players, ...view.leftPlayers];
  const linesOf = (id: string) => bv.lines[id] ?? 0;
  const move = (m: BingoMoveInput) => actions.gameMove({ kind: 'bingo', move: m });

  // my layout while arranging: kept here, sent ~300 ms after the last tap
  const [draft, setDraft] = useState<number[]>(() => bv.mine ?? EMPTY);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const editSeq = useRef(0);
  const sentSeq = useRef(0);
  const sendTimer = useRef<number>();
  const mineKey = bv.mine?.join(',') ?? '';
  useEffect(() => {
    if (bv.mine && editSeq.current === sentSeq.current) setDraft(bv.mine);
  }, [mineKey]);
  /** saves my layout; false when it didn't save (say: show why) */
  const flush = async (say = false): Promise<boolean> => {
    tm.clear(sendTimer.current);
    if (editSeq.current === sentSeq.current) return true;
    const seq = editSeq.current;
    const m: PluggedMove = { kind: 'bingo', move: { type: 'grid', grid: draftRef.current } };
    const ok = await (say ? actions.gameMove(m) : actions.gameMoveQuiet(m));
    if (ok) sentSeq.current = Math.max(sentSeq.current, seq);
    return ok;
  };
  const onSetupCell = (i: number) => {
    if (!setup || iAmReady || watching || busy) return;
    unlockSpeech();
    const g = draft.slice();
    if (g[i]) {
      g[i] = 0;
      bingoSfx.unplace();
    } else {
      const n = nextNumber(g);
      if (n === null) return;
      g[i] = n;
      bingoSfx.place();
    }
    setDraft(g);
    editSeq.current++;
    tm.clear(sendTimer.current);
    sendTimer.current = tm.later(() => void flush(), 300);
  };
  const setupAction = async (type: 'auto' | 'ready') => {
    if (busy) return;
    unlockSpeech();
    setBusy(true);
    // Ready locks what the server has: not before my layout is saved
    if (!(await flush(type === 'ready')) && type === 'ready') return setBusy(false);
    // the server's answer becomes my layout
    sentSeq.current = editSeq.current;
    await move({ type });
    setBusy(false);
  };
  const onPlayCell = async (i: number) => {
    const n = bv.mine?.[i] ?? 0;
    if (!myTurn || busy || !n || called.has(n)) return;
    unlockSpeech();
    setBusy(true);
    await move({ type: 'call', num: n });
    setBusy(false);
  };

  // the big ball over the card for each new call, and the BINGO stamp at the end
  const [flash, setFlash] = useState<{ seq: number; num: number; who: string; mine: boolean } | null>(null);
  const [burst, setBurst] = useState<{ win: boolean; who: string } | null>(null);
  useEffect(() => {
    if (!flash) return;
    const t = tm.later(() => setFlash(null), 1500);
    return () => tm.clear(t);
  }, [flash?.seq]);

  // a call: the stamp, then BINGO, my new line, or a rival one line away
  const lastSeq = useRef(bv.last?.seq ?? null);
  const prevLines = useRef<Record<string, number>>(bv.lines);
  useEffect(() => {
    const last = bv.last;
    const before = prevLines.current;
    prevLines.current = bv.lines;
    if (!last || last.seq === lastSeq.current) return;
    lastSeq.current = last.seq;
    bingoSfx.stamp();
    setFlash({ seq: last.seq, num: last.num, who: name(last.playerId), mine: last.playerId === view.meId });
    if (last.auto && last.playerId === view.meId) actions.toast("Time's up. A number was called for you");
    if (bv.phase === 'over' && bv.winner) {
      const iWon = bv.winner === view.meId;
      tm.later(() => (iWon ? bingoSfx.bingo() : bingoSfx.lose()), 950);
      if (iWon) tm.later(() => confettiAt(boardRef.current, { count: 90, spread: 1.4 }), 1100);
      const who = name(bv.winner);
      tm.later(() => setBurst({ win: iWon, who }), 900);
      navigator.vibrate?.([30, 40, 30]);
      return;
    }
    if (bv.phase !== 'play') return;
    const now1 = linesOf(view.meId);
    const was = before[view.meId] ?? 0;
    if (me && now1 > was) {
      tm.later(() => bingoSfx.line(), 150);
      const text = now1 >= BINGO_GOAL - 1 ? 'One more line for BINGO!' : now1 - was > 1 ? `${now1 - was} lines at once!` : 'Line done!';
      show({ text, sub: litLetters(now1), tone: 'good' }, 900);
      return;
    }
    const close = bv.seats.find((id) => id !== view.meId && linesOf(id) === BINGO_GOAL - 1 && (before[id] ?? 0) < BINGO_GOAL - 1);
    if (close) show({ text: `${name(close)} needs one more line! 👀`, tone: 'red' }, 900);
  }, [bv.last?.seq]);

  // setup over: a bell and who calls first
  const phaseRef = useRef(bv.phase);
  useEffect(() => {
    const was = phaseRef.current;
    phaseRef.current = bv.phase;
    if (bv.phase !== 'over') setBurst(null);
    if (was !== 'setup' || bv.phase !== 'play') return;
    bingoSfx.start();
    show({ text: 'Grids ready!', sub: bv.starter === view.meId ? 'You call first' : `${name(bv.starter)} calls first`, tone: 'info' });
  }, [bv.phase]);

  useEffect(() => {
    if (myTurn) sfx.turn();
  }, [myTurn]);

  const endsAt = setup ? local(bv.setupEndsAt) : local(bv.callEndsAt);
  const msLeft = endsAt === null ? 0 : Math.max(0, endsAt - now);
  const secLeft = Math.ceil(msLeft / 1000);
  const urgent = (setup && !iAmReady && !watching) || myTurn;
  useEffect(() => {
    if (urgent && secLeft > 0 && secLeft <= 5) bingoSfx.tick();
  }, [secLeft]);

  // what the card shows: my draft while arranging, my card after, the 1–25 board for watchers
  const myGrid = watching ? null : setup && !iAmReady ? draft : (bv.mine ?? EMPTY);
  const grid = myGrid ?? CALL_BOARD;
  const done = myGrid && !setup ? bingoDoneLines(myGrid, bv.called) : [];
  const lit = watching ? 0 : linesOf(view.meId);
  const placing = setup && !iAmReady && !watching ? nextNumber(draft) : undefined;
  const live = setup ? !iAmReady && !watching && !busy : myTurn && !busy;
  const readyCount = bv.seats.filter((id) => bv.ready[id]).length;
  const recent = bv.called.slice(0, -1).slice(-6).reverse();
  const lineWord = (n: number) => `${n} ${n === 1 ? 'line' : 'lines'}`;

  let status = '';
  if (playing && setup) status = watching ? 'Players are arranging their grids' : iAmReady ? 'Waiting for the others to get ready' : 'Arrange your grid: tap a cell';
  else if (playing && bv.phase === 'play' && bv.turnId) status = myTurn ? 'Your turn: call a number' : me ? `Waiting for ${name(bv.turnId)}` : `${name(bv.turnId)} is calling`;

  const infoMine = me && (
    <div className="bg-info">
      <p className="tinfo-counts">
        <span>{`➖ Your lines: ${lit} of ${BINGO_GOAL}`}</span>
        <span>{`📣 ${bv.called.length} of ${BINGO_MAX} called`}</span>
        <span>{`⏱️ ${bv.callSec} s to call a number`}</span>
      </p>
    </div>
  );
  const tips = ['A number that finishes two of your lines at once is gold', 'Call numbers from your nearly full lines', 'Grids are secret, but the letters show who is close'];

  return (
    <main className={cx('table lu-table pt-table pr-wide bg-table', myTurn && 'pt-my-turn', order.length > 4 && 'bg-many', watching && 'bg-watching')}>
      <div className="lu-room bg-room" aria-hidden />
      <div className="lu-stage pt-stage bg-stage">
        <div ref={boardRef} className={cx('bg-wrap', `ph-${bv.phase}`)}>
          <BingoGrid
            grid={grid}
            called={called}
            done={done}
            lit={lit}
            fresh={bv.phase === 'setup' ? null : (bv.last?.num ?? null)}
            live={live}
            placing={placing}
            glow={bv.phase === 'over' && bv.winner === view.meId}
            marker={watching ? undefined : marker}
            className={cx(myTurn && 'my-turn', setup && 'arranging', watching && 'watch')}
            onCell={(i) => (setup ? onSetupCell(i) : void onPlayCell(i))}
          />
          {flash && <CallFlash key={flash.seq} num={flash.num} who={flash.who} mine={flash.mine} />}
          {burst && <BingoBurst win={burst.win} who={burst.who} />}
          {setup ? (
            <SetupPanel
              msLeft={msLeft}
              totalMs={bv.setupSec * 1000}
              next={myGrid ? nextNumber(myGrid) : null}
              placed={myGrid ? placedCount(myGrid) : 0}
              ready={iAmReady}
              readyCount={readyCount}
              players={bv.seats.length}
              watching={watching}
              busy={busy}
              onAuto={() => void setupAction('auto')}
              onReady={() => void setupAction('ready')}
            />
          ) : (
            <CallPanel
              myTurn={myTurn}
              caller={bv.phase === 'play' && bv.turnId ? name(bv.turnId) : null}
              msLeft={msLeft}
              totalMs={bv.callSec * 1000}
              last={bv.last ? { num: bv.last.num, who: name(bv.last.playerId), auto: bv.last.auto, seq: bv.last.seq } : null}
              recent={recent}
              calledCount={bv.called.length}
            />
          )}
        </div>
      </div>
      <Rails
        items={railCorners(order, view.meId, cornerOf).map(({ id, corner }) => {
          const pl = view.players.find((x) => x.id === id);
          const ready = !!bv.ready[id];
          return {
            id,
            corner,
            node: (
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={SEAT_COL}
                turn={playing && bv.phase === 'play' && id === bv.turnId}
                mine={id === view.meId}
                out={!pl}
                bubble={bubbleOf(id)}
                turnEndsAt={null}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={setup ? (ready ? '✓' : '…') : <Letters lines={linesOf(id)} />}
                bigKey={setup ? `r${ready}` : linesOf(id)}
                label={setup ? (ready ? 'Ready' : 'Arranging') : undefined}
                turnText="Calling"
                myTurnText="Your call!"
                skin={cx('bg-seat', setup ? 'is-setup' : 'is-play', setup && ready && 'is-ready', !setup && linesOf(id) === BINGO_GOAL - 1 && 'close', bv.winner === id && 'won')}
              />
            ),
          };
        })}
      />
      <PartyChrome
        view={view}
        actions={actions}
        auth={auth}
        notes={notes}
        base={base}
        status={status}
        mine={urgent}
        infoMine={infoMine}
        tips={tips}
        leaveWhat="You leave the game and can't win"
        kickWhat="They leave the game"
        watchNote="👀 Watching · you'll play next game"
        over={
          overReady && (
            <PartyOver
              view={view}
              ids={order}
              placeOf={(id) => bv.places[id] ?? order.length}
              colorOf={(id) => placeCol(bv.places[id] ?? order.length)}
              line={(id) => (id === bv.winner ? 'BINGO!' : lineWord(linesOf(id)))}
              onNext={() => base.setOverSeen(true)}
            >
              <BingoReveal bv={bv} ids={order} name={name} meId={view.meId} marker={marker} />
            </PartyOver>
          )
        }
      />
    </main>
  );
}
