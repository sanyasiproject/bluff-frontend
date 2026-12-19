// The Rasta Rok table: a haveli courtyard filling the height, my edge at the bottom, players on the rails, wall tools beside the board
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-rasta-court.css';
import '../../styles/land-rasta.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { confettiAt } from '../../lib/motion';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import { PARTY_COLORS, RASTA_TURN_LIMIT, rastaWallsOf, type RastaMoveInput, type RastaView, type RastaWall } from '../../types';
import type { TableProps } from '../registry';
import { useOverReady, usePartyBase, useSeatOrder } from '../turnkit/base';
import { colorName } from '../turnkit/ColorMark';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat } from '../turnkit/RailSeat';
import { pathOf, placeIn, stepsText, wallCost, wallWhy } from './lib';
import { RastaBoard, type PathHint } from './RastaBoard';
import { rastaLooks } from './pawnArt';
import { RastaRecap } from './RastaRecap';
import { Bricks, RastaTools } from './RastaTools';
import { rastaSfx } from './sounds';
import { useRastaLog } from './useRastaLog';

export function RastaTable(props: TableProps) {
  const rv = props.view.plugged?.kind === 'rasta' ? props.view.plugged.rasta : null;
  if (!rv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Laying the courtyard…</p>
      </main>
    );
  }
  return <RastaInner {...props} rv={rv} />;
}

function RastaInner({ view, actions, bubbles, auth, notes = [], rv }: TableProps & { rv: RastaView }) {
  const order = useSeatOrder(view, rv.seats);
  // cleared on unmount, so no sound or effect fires after leaving
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'step' | 'wall'>('step');
  const [ghost, setGhost] = useState<RastaWall | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const turnEndsAt = useTurnEndsAt(view);
  const overReady = useOverReady(view);
  const people = [...view.players, ...view.leftPlayers];
  const colors = rv.seats.map((_, i) => PARTY_COLORS[i % PARTY_COLORS.length]);
  // each seat's pawn look, as its player picked it (everyone sees it)
  const looks = rastaLooks(view.players, rv.seats);
  const seatOf = (id: string | null | undefined) => rv.seats.indexOf(id ?? '');
  const colorOf = (id: string | null | undefined) => colors[Math.max(0, seatOf(id))];
  const mySeat = me ? seatOf(view.meId) : -1;
  const rot = mySeat >= 0 ? rv.sides[mySeat] : 0;
  const myTurn = playing && mySeat >= 0 && rv.turnId === view.meId && !rv.end;
  const live = myTurn && !busy;
  // walls each seat started with (3 players: one fewer for the open run)
  const totalOf = (id: string) => rastaWallsOf(rv.seats.length, rv.sides[Math.max(0, seatOf(id))]);
  // rails by where each runner starts on my turned board: me near left, then left, top, right (3 players too)
  const cornerOf = (id: string) => ['bl', 'tl', 'tr', 'br'][(rv.sides[Math.max(0, seatOf(id))] - rot + 4) % 4];
  const leftOf = (id: string) => rv.wallsLeft[id] ?? 0;
  const myLeft = leftOf(view.meId);
  const why = ghost ? wallWhy(rv, ghost, myLeft) : null;
  const cost = ghost && !why ? wallCost(rv, ghost) : [];
  const costs = rv.seats.map((id) => cost.find((x) => x.id === id)?.plus ?? 0);
  const four = rv.seats.length > 2;
  const log = useRastaLog(rv);
  const wonSeat = rv.end === 'goal' && rv.winner ? seatOf(rv.winner) : -1;
  const walling = mode === 'wall' && live;
  const ghostKey = ghost && !why ? `${ghost.r}-${ghost.c}-${ghost.o}` : '';
  // dots for my shortest way; while walling, every rival's way (round my ghost wall when it fits)
  const paths = useMemo<PathHint[]>(() => {
    if (rv.end || mySeat < 0 || !playing) return [];
    const walls = ghost && !why ? [...rv.walls, ghost] : rv.walls;
    if (walling) return rv.seats.flatMap((_, i) => (i === mySeat || rv.pawns[i] < 0 ? [] : [{ seat: i, cells: pathOf(walls, rv.pawns[i], rv.sides[i]), strong: !!ghostKey }]));
    return [{ seat: mySeat, cells: pathOf(rv.walls, rv.pawns[mySeat], rv.sides[mySeat]), strong: myTurn }];
  }, [rv.walls.length, rv.pawns.join(), rv.end, mySeat, playing, walling, ghostKey, myTurn]);

  // a fresh turn or move clears my half-made wall
  useEffect(() => {
    setGhost(null);
    setMode('step');
  }, [rv.last?.seq, rv.turnId]);

  // each move: a tap or hop for a step, a thud for a wall, and a warning one step from the goal
  const lastSeq = useRef(rv.last?.seq ?? null);
  useEffect(() => {
    const last = rv.last;
    if (!last || last.seq === lastSeq.current) return;
    lastSeq.current = last.seq;
    if (last.type === 'wall') return rastaSfx.wall();
    if (last.jump) rastaSfx.hop();
    else rastaSfx.step();
    if (rv.end || view.phase !== 'playing') return;
    if (rv.dist[last.playerId] === 1) {
      const mine = last.playerId === view.meId;
      tm.later(() => rastaSfx.near(), 250);
      show({ text: mine ? 'One step to go! 🏁' : `${name(last.playerId)} is one step away! 🏁`, sub: mine ? undefined : 'Block the way!', tone: mine ? 'good' : 'red' }, 300);
    }
  }, [rv.last?.seq]);

  // the game's end: fireworks for my win
  useEffect(() => {
    if (!rv.end) return;
    const w = rv.winner;
    const iWon = !!w && w === view.meId;
    if (iWon) {
      tm.later(() => rastaSfx.win(), 350);
      tm.later(() => confettiAt(boardRef.current?.querySelector<HTMLElement>('.rr-pawn.won') ?? boardRef.current, { count: 80, spread: 1.3 }), 400);
      navigator.vibrate?.([30, 40, 30]);
    }
    if (!w) return;
    if (rv.end === 'goal') show({ text: iWon ? 'You reach the far side! 🎉' : `${name(w)} reaches the far side! 🎉`, tone: iWon ? 'gold' : 'info' }, 350);
    else if (rv.end === 'limit') show({ text: 'Turn limit reached', sub: iWon ? 'You are closest and win' : `${name(w)} is closest and wins`, tone: iWon ? 'gold' : 'info' }, 200);
    else show({ text: iWon ? 'You win! 🎉' : `${name(w)} wins! 🎉`, sub: 'The others left', tone: iWon ? 'gold' : 'info' }, 200);
  }, [rv.end]);

  useEffect(() => {
    if (myTurn) sfx.turn();
  }, [myTurn]);

  const send = async (move: RastaMoveInput) => {
    unlockSpeech();
    setBusy(true);
    const ok = await actions.gameMove({ kind: 'rasta', move });
    setBusy(false);
    return ok;
  };
  const step = (to: number) => void send({ type: 'step', to });
  const toggle = () => {
    if (mode === 'wall') {
      setMode('step');
      setGhost(null);
    } else if (myLeft <= 0) actions.toast('No walls left');
    else setMode('wall');
  };
  const turnGhost = () => setGhost((g) => (g ? { ...g, o: g.o === 'h' ? 'v' : 'h' } : g));
  const cancel = () => {
    setGhost(null);
    setMode('step');
  };
  const place = async () => {
    if (!ghost || !live) return;
    if (why) {
      rastaSfx.nope();
      actions.toast(why);
      return;
    }
    if (await send({ type: 'wall', r: ghost.r, c: ghost.c, o: ghost.o })) setGhost(null);
  };
  const pickGhost = (w: RastaWall) => {
    setGhost(w);
    if (wallWhy(rv, w, myLeft)) rastaSfx.nope();
  };

  // laptops: R turns the wall, Enter places it, Esc cancels
  const keys = useRef({ place, turnGhost, cancel });
  keys.current = { place, turnGhost, cancel };
  useEffect(() => {
    if (mode !== 'wall') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') keys.current.cancel();
      else if (e.key === 'r' || e.key === 'R') keys.current.turnGhost();
      else if (e.key === 'Enter') void keys.current.place();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode]);

  let status = '';
  if (playing && rv.turnId && !rv.end) {
    if (!myTurn) status = `${name(rv.turnId)}'s turn`;
    else if (mode === 'step') status = 'Your turn: step or build a wall';
    else if (!ghost) status = 'Tap a groove between the slabs';
    else if (why) status = why;
    else {
      const hit = cost.find((x) => x.id !== view.meId);
      status = hit ? `Slows ${name(hit.id)} by ${hit.plus} · ✓ Place` : 'Fits here · tap ✓ Place';
    }
  }
  const myDist = rv.dist[view.meId];
  const infoMine = mySeat >= 0 && (
    <p className="tinfo-counts">
      <span>{`🏁 Your path: ${myDist ?? '–'} steps`}</span>
      <span>{`🧱 Walls left: ${myLeft} of ${totalOf(view.meId)}`}</span>
      <span>{`🔁 Turn ${rv.moves + 1} of ${RASTA_TURN_LIMIT}`}</span>
    </p>
  );
  const tips = ['Glowing slabs show where you can step; dots show your shortest way', 'Tap 🧱 Wall, then a groove; tap it again to turn it', 'A wall must leave everyone a way through'];
  const gone = (id: string) => rv.pawns[seatOf(id)] < 0;
  const chipOf = (id: string) => <i className="rr-chip" style={{ ['--c' as string]: colorOf(id) } as CSSProperties} />;

  return (
    <main
      className={cx('table lu-table pt-table pr-wide rr-table', myTurn && 'pt-my-turn', mySeat >= 0 && (playing || !!rv.end) && 'rr-has-tools')}
      style={{ ['--turn-col' as string]: rv.turnId ? colorOf(rv.turnId) : '#fff' } as CSSProperties}
    >
      <div className="lu-room rr-room" aria-hidden />
      <div className="lu-stage pt-stage">
        <div className="lu-plane pt-plane">
          <div ref={boardRef} className="rr-yard">
            <RastaBoard
              v={rv}
              colors={colors}
              looks={looks}
              rot={rot}
              mine={mySeat}
              live={live}
              mode={mode}
              ghost={mode === 'wall' ? ghost : null}
              ghostOk={!why}
              costs={costs}
              paths={paths}
              route={wonSeat >= 0 ? log.routes[wonSeat] : null}
              onStep={step}
              onGhost={pickGhost}
            />
          </div>
        </div>
        {mySeat >= 0 && playing && !rv.end && (
          <RastaTools left={myLeft} live={live} mode={mode} hasGhost={!!ghost} ok={!why} onMode={toggle} onTurn={turnGhost} onPlace={() => void place()} />
        )}
      </div>
      <Rails
        items={order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const out = gone(id);
          const d = rv.dist[id];
          const plus = costs[seatOf(id)] ?? 0;
          return {
            id,
            corner: cornerOf(id),
            node: (
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={playing && id === rv.turnId && !rv.end}
                mine={id === view.meId}
                out={out}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={out || d === undefined || d < 0 ? '–' : d}
                bigKey={d}
                label={out ? 'left the game' : d === 1 ? 'step to go' : 'steps to go'}
                turnText="Thinking"
                chip
                icon={chipOf(id)}
              >
                <span className="rr-seat-row">
                  <Bricks left={leftOf(id)} total={totalOf(id)} />
                  {plus > 0 && (
                    <b className="rr-plus" style={{ ['--pc' as string]: colorOf(id) } as CSSProperties} data-no-translate>{`+${plus}`}</b>
                  )}
                </span>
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
        leaveWhat={four ? 'Your goti leaves the board; your walls stay' : 'Your opponent wins'}
        kickWhat={four ? 'Their goti leaves the board; their walls stay' : 'The game stops'}
        watchNote="👀 Watching · you'll play next game"
        myIcon={chipOf(view.meId)}
        youAre={{ color: colorOf(view.meId), name: colorName(colorOf(view.meId)) }}
        over={
          overReady && (
            <PartyOver
              view={view}
              ids={order}
              placeOf={(id) => placeIn(rv, id)}
              colorOf={colorOf}
              line={(id) => (gone(id) ? 'left the game' : id === rv.winner && rv.end === 'goal' ? 'reached the far side' : stepsText(Math.max(0, rv.dist[id] ?? 0)))}
              onNext={() => base.setOverSeen(true)}
            >
              <RastaRecap v={rv} log={log} colorOf={colorOf} nameOf={name} />
            </PartyOver>
          )
        }
      />
    </main>
  );
}
