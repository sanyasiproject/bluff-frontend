// The Tapu table: an island in a lagoon; step your goti, then sink a tile; player cards on the rails show free moves
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-tapu.css';
import '../../styles/land-tapu-land.css';
import '../../styles/land-tapu-fx.css';
import '../../styles/land-tapu-ui.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { MEDALS } from '../../lib/common';
import { confettiAt } from '../../lib/motion';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import { tapuMoves, tapuSinkable, type TapuMoveInput, type TapuView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { useOverHold } from '../../lib/overHold';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat } from '../turnkit/RailSeat';
import { movesBySeat } from './island';
import { TapuBoard, TapuGoti, type TapuGone, type TapuTrail } from './TapuBoard';
import { tapuLooks } from './pawnArt';
import { TapuRecap, TurnTrack } from './TapuParts';
import { tapuSfx } from './sounds';

export function TapuTable(props: TableProps) {
  const tv = props.view.plugged?.kind === 'tapu' ? props.view.plugged.tapu : null;
  if (!tv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Raising the island…</p>
      </main>
    );
  }
  return <TapuInner {...props} tv={tv} />;
}

function TapuInner({ view, actions, bubbles, auth, notes = [], tv }: TableProps & { tv: TapuView }) {
  const order = useSeatOrder(view, tv.seats);
  // cleared on unmount, so no sound or effect fires after leaving
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, colorOf, cornerOf, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const [splash, setSplash] = useState<{ seq: number; delay: number } | null>(null);
  const [gone, setGone] = useState<TapuGone[]>([]);
  const boardRef = useRef<HTMLDivElement>(null);
  const turnEndsAt = useTurnEndsAt(view);
  // the podium waits for a stuck goti to go under
  const overReady = useOverHold(view, gone.length > 0);
  const myTurn = playing && tv.turnId === view.meId && !!me;
  const people = [...view.players, ...view.leftPlayers];
  const leftIds = view.leftPlayers.map((p) => p.id);
  const seatOf = (id: string | null | undefined) => tv.seats.indexOf(id ?? '');
  const mySeat = seatOf(view.meId);
  const colors = tv.seats.map((id) => colorOf(id));
  // each seat's pawn look, as its player picked it (everyone sees it)
  const looks = tapuLooks(view.players, tv.seats);
  const moves = useMemo(() => movesBySeat(tv.tiles, tv.pieces, tv.size), [tv.tiles, tv.pieces, tv.size]);
  const isOut = (id: string) => tv.out.includes(id) || (tv.pieces[seatOf(id)] ?? -1) < 0;
  const movesOf = (id: string) => (isOut(id) ? 0 : (moves[seatOf(id)] ?? 0));
  const tilesLeft = tv.tiles.filter(Boolean).length;
  const live = myTurn && !busy;
  const steps = useMemo(() => new Set(live && tv.step === 'move' ? tv.steps : []), [live, tv.step, tv.steps]);
  const sinkable = useMemo(() => new Set(live && tv.step === 'sink' ? tapuSinkable(tv.tiles, tv.pieces) : []), [live, tv.step, tv.tiles, tv.pieces]);
  // while I sink: where each rival could step next, as pips
  const reach = useMemo(() => {
    const m = new Map<number, number[]>();
    if (!live || tv.step !== 'sink') return m;
    tv.pieces.forEach((at, seat) => {
      if (seat === mySeat || at < 0) return;
      for (const c of tapuMoves(tv.tiles, tv.pieces, tv.size, at)) m.set(c, [...(m.get(c) ?? []), seat]);
    });
    return m;
  }, [live, tv.step, tv.tiles, tv.pieces, tv.size, mySeat]);
  const trail: TapuTrail | null = tv.last ? { seq: tv.last.seq, from: tv.last.from, to: tv.last.to, sunk: tv.last.sunk, color: colorOf(tv.last.playerId) } : null;
  const champ = view.phase === 'over' && !view.stopped && tv.winner ? seatOf(tv.winner) : -1;

  // each turn: a thud on the step, then the tile cracks and sinks with a splash
  const lastKey = useRef(tv.last ? `${tv.last.seq}|${tv.last.sunk}` : null);
  useEffect(() => {
    const last = tv.last;
    if (!last) return;
    const key = `${last.seq}|${last.sunk}`;
    if (key === lastKey.current) return;
    const stepped = !lastKey.current?.startsWith(`${last.seq}|`);
    lastKey.current = key;
    if (stepped) tapuSfx.step();
    if (last.sunk !== null) {
      const delay = stepped ? 380 : 0;
      setSplash({ seq: last.seq, delay });
      tm.later(() => tapuSfx.sink(), delay + 420);
      if (last.playerId !== view.meId) navigator.vibrate?.(20);
    }
  }, [tv.last?.seq, tv.last?.sunk]);

  // a goti leaves the island (its player is out): it spins and goes under where it stood
  const prevPieces = useRef(tv.pieces);
  useEffect(() => {
    const before = prevPieces.current;
    prevPieces.current = tv.pieces;
    if (before.length !== tv.pieces.length) return;
    const fresh = tv.pieces.flatMap((at, seat) => (at < 0 && before[seat] >= 0 ? [{ key: `${seat}.${tv.moves}`, seat, at: before[seat] }] : []));
    if (!fresh.length) return;
    setGone((g) => [...g, ...fresh]);
    tm.later(() => setGone((g) => g.filter((x) => !fresh.some((f) => f.key === x.key))), 1700);
  }, [tv.pieces]);

  // someone new is out: a banner (leavers get the room's own line)
  const outSeen = useRef(tv.out.length);
  useEffect(() => {
    const fresh = tv.out.slice(outSeen.current);
    outSeen.current = tv.out.length;
    const stuck = fresh.filter((id) => !leftIds.includes(id));
    if (!stuck.length || view.phase === 'over') return;
    tapuSfx.out();
    const id = stuck[stuck.length - 1];
    if (id === view.meId) show({ text: "You're stuck and out 🌊", sub: 'No tile to step to', tone: 'red' }, 500, 2200);
    else show({ text: `${name(id)} is stuck and out 🌊`, tone: 'info' }, 500, 1900);
  }, [tv.out.length]);

  // my turn: a short banner for each of the two steps
  useEffect(() => {
    if (!myTurn) return;
    if (tv.step === 'move') {
      sfx.turn();
      show({ text: 'Your turn', sub: 'Step, then sink a tile', tone: 'good' }, 150, 1200);
    } else show({ text: 'Now sink a tile 🌊', sub: 'Tap any empty tile', tone: 'info' }, 320, 1300);
  }, [myTurn, tv.step]);

  // the end: the winner's goti gets a crown and light; confetti on my win
  useEffect(() => {
    if (view.phase !== 'over' || view.stopped || !tv.winner) return;
    const iWon = tv.winner === view.meId;
    tm.later(() => tapuSfx.win(), 500);
    if (iWon) tm.later(() => confettiAt(boardRef.current?.querySelector('.tp-piece.champ') ?? boardRef.current, { count: 70, spread: 1.1 }), 600);
    show({ text: iWon ? 'Last one moving! 🏝️' : `${name(tv.winner)} is the last one moving`, sub: iWon ? 'The island is yours' : undefined, tone: iWon ? 'gold' : 'info' }, 700, 1700);
  }, [view.phase, tv.winner]);

  const send = async (move: TapuMoveInput) => {
    setBusy(true);
    await actions.gameMove({ kind: 'tapu', move });
    setBusy(false);
  };
  const tap = (cell: number) => {
    if (!myTurn || busy) return;
    unlockSpeech();
    if (tv.step === 'move') {
      if (steps.has(cell)) return void send({ type: 'move', to: cell });
      tapuSfx.nope();
      actions.toast(cell === tv.pieces[mySeat] ? 'Tap a tile with footprints to step' : tv.tiles[cell] ? "You can't step there" : "You can't cross the water");
      return;
    }
    if (sinkable.has(cell)) return void send({ type: 'sink', at: cell });
    tapuSfx.nope();
    actions.toast(tv.tiles[cell] ? 'Sink an empty tile' : 'That tile is already sunk');
  };

  let status = '';
  if (playing && tv.turnId) {
    if (myTurn) status = tv.step === 'move' ? 'Step: tap a tile with footprints' : 'Sink: tap any empty tile';
    else status = tv.step === 'move' ? `${name(tv.turnId)} is stepping` : `${name(tv.turnId)} is sinking a tile`;
  }
  const myMoves = me && !isOut(view.meId) ? movesOf(view.meId) : 0;
  const infoMine = me && (
    <div className="tp-info">
      <p className="tinfo-counts">
        <span>{`🏝️ ${tilesLeft} tiles left on a ${tv.size} × ${tv.size} island`}</span>
        <span>{`👣 You can step to ${myMoves} tiles now`}</span>
        <span>{`🌊 ${tv.moves} turns played`}</span>
      </p>
    </div>
  );
  const tips = ['Step first, then sink one empty tile', 'Sink the tiles next to a rival to box them in', 'Keep open sand around your own goti', 'Corners and edges trap you faster'];
  const active = view.phase === 'over' ? -1 : seatOf(tv.turnId);
  const placeOf = (id: string) => tv.places[id] ?? (id === tv.winner ? 1 : order.length);
  const overLine = (id: string) => (id === tv.winner ? 'Last one moving' : leftIds.includes(id) ? 'Left the game' : 'Stuck');
  const gotiIcon = (id: string) => <TapuGoti seat={Math.max(0, seatOf(id))} color={colorOf(id)} look={looks[seatOf(id)]} className="chip" />;

  return (
    <main className={cx('table lu-table pt-table pr-wide tp-table', myTurn && 'pt-my-turn', myTurn && `tp-${tv.step}`)} style={{ ['--turn-col' as string]: tv.turnId ? colorOf(tv.turnId) : '#fff' } as CSSProperties}>
      <div className="lu-room tp-room" aria-hidden />
      <div className="lu-stage pt-stage">
        <div ref={boardRef} className="lu-plane pt-plane tp-stage">
          <TapuBoard
            size={tv.size}
            tiles={tv.tiles}
            pieces={tv.pieces}
            colors={colors}
            looks={looks}
            steps={steps}
            sinkable={sinkable}
            reach={reach}
            moves={playing ? moves : undefined}
            active={active}
            mine={mySeat}
            champ={champ}
            trail={trail}
            splash={!!trail && trail.seq === splash?.seq}
            splashDelay={splash?.delay}
            gone={gone}
            mode={live ? tv.step : null}
            onTap={myTurn ? tap : undefined}
          />
        </div>
      </div>
      <Rails
        items={order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const out = isOut(id);
          const place = tv.places[id];
          const n = movesOf(id);
          const turn = playing && id === tv.turnId;
          return {
            id,
            corner: cornerOf(id),
            node: (
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={turn}
                mine={id === view.meId}
                out={out}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={out ? (place ? (MEDALS[place - 1] ?? `${place}th`) : '🌊') : n}
                bigKey={out ? `o${place ?? ''}` : n}
                label={out ? 'out' : n === 1 ? 'move' : 'moves'}
                turnText={tv.step === 'move' ? 'Stepping' : 'Sinking'}
                myTurnText={tv.step === 'move' ? 'Step!' : 'Sink!'}
                skin={cx('tp-seat', playing && !out && n <= 2 && 'tp-danger')}
                chip
                icon={gotiIcon(id)}
              >
                {turn && <TurnTrack step={tv.step} mine={id === view.meId} />}
                {out && <span className="tp-row out">{leftIds.includes(id) ? '👋 Left' : '🌊 Stuck'}</span>}
                {!out && !turn && playing && n <= 2 && <span className="tp-row warn">⚠️ Almost stuck</span>}
              </RailSeat>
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
        mine={myTurn}
        infoMine={infoMine}
        tips={tips}
        leaveWhat="Your goti leaves the island and you count as out"
        kickWhat="Their goti leaves the island"
        watchNote="👀 Watching · you'll play next game"
        myIcon={gotiIcon(view.meId)}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={colorOf} line={overLine} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && <TapuRecap tv={tv} colors={colors} looks={looks} nameOf={name} />}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
