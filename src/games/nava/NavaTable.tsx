// The Navakankari table: a carved, brass-inlaid board on a lamp-lit rug, the phase medallion in its heart, Light and Dark on the rails with their trays
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-nava.css';
import '../../styles/land-nava-pieces.css';
import '../../styles/land-nava-seats.css';
import '../../styles/land-nava-fx.css';
import '../../styles/land-nava-rules.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { confettiAt } from '../../lib/motion';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import { useTimeouts } from '../../lib/useTimeouts';
import type { NavaMoveInput, NavaView } from '../../types';
import type { TableProps } from '../registry';
import { useOverReady, usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat } from '../turnkit/RailSeat';
import { NavaChip, NavaDefs, NavaTaken, NavaTray } from './NavaArt';
import { NavaBoard } from './NavaBoard';
import { navaLooks } from './designs';
import { NavaMedal, type MedalKind } from './NavaMedal';
import { NavaRecap } from './NavaRecap';
import { NavaTools } from './NavaTools';
import { canFly, freshMills, millsOnBoard, SEAT_COLORS, SEAT_NAMES } from './lib';
import { navaSfx } from './sounds';

const NONE: NavaView['legal'] = { place: [], move: [], remove: [] };

export function NavaTable(props: TableProps) {
  const nv = props.view.plugged?.kind === 'nava' ? props.view.plugged.nava : null;
  if (!nv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Setting out the gotis…</p>
      </main>
    );
  }
  return <NavaInner {...props} nv={nv} />;
}

function NavaInner({ view, actions, bubbles, auth, notes = [], nv }: TableProps & { nv: NavaView }) {
  const order = useSeatOrder(view, nv.seats);
  // cleared on unmount, so no sound or effect fires after leaving
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, cornerOf, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const turnEndsAt = useTurnEndsAt(view);
  const overReady = useOverReady(view);
  const seatOf = (id: string | null | undefined) => Math.max(0, nv.seats.indexOf(id ?? ''));
  const mySeat = me && nv.seats.includes(view.meId) ? nv.seats.indexOf(view.meId) : null;
  const colorOf = (id: string | null | undefined) => SEAT_COLORS[seatOf(id)];
  // each seat's goti design, as its player picked it (everyone sees it)
  const looks = navaLooks(view.players, nv);
  const myTurn = playing && mySeat !== null && nv.turnId === view.meId && !nv.end;
  const legal = myTurn && !busy ? nv.legal : NONE;
  const people = [...view.players, ...view.leftPlayers];
  const removing = nv.step === 'remove' && !nv.end;
  const fresh = useMemo(() => freshMills(nv), [nv.last?.seq, nv.cells]);
  const standing = useMemo(() => millsOnBoard(nv.cells), [nv.cells]);
  const lastTaker = nv.last?.type === 'remove' ? nv.last.playerId : null;
  const takenSeat = lastTaker ? 1 - seatOf(lastTaker) : null;
  const flyNow = !!nv.turnId && canFly(nv, nv.turnId);
  const won = nv.end ? (nv.winner ? seatOf(nv.winner) : -1) : null;

  // a fresh step clears my pick
  useEffect(() => setSel(null), [nv.last?.seq, nv.turnId, nv.step]);

  // each new step: its sound, and a banner for a line of three
  const seenSeq = useRef(nv.last?.seq ?? 0);
  useEffect(() => {
    const l = nv.last;
    if (!l || l.seq === seenSeq.current) return;
    seenSeq.current = l.seq;
    if (l.type === 'remove') navaSfx.take();
    else if (l.type === 'place') navaSfx.place();
    else navaSfx.slide();
    if (l.type === 'remove' && l.playerId !== view.meId && mySeat !== null && !nv.end) show({ text: `${name(l.playerId)} took your goti`, tone: 'red' }, 0, 1300);
    if (l.type === 'remove' || l.mills < 1) return;
    tm.later(() => navaSfx.mill(), 120);
    const mine = l.playerId === view.meId;
    if (mine) show({ text: l.mills > 1 ? 'Two lines at once! 🔥' : 'Line of three! ⭕', sub: removing && playing ? 'Now take one of their gotis' : undefined, tone: 'gold' });
    else show({ text: l.mills > 1 ? `${name(l.playerId)} makes two lines at once! 🔥` : `${name(l.playerId)} makes a line of three! ⭕`, sub: removing && playing && mySeat !== null ? 'One of your gotis will go' : undefined, tone: 'red' });
  }, [nv.last?.seq]);

  // the first time each player can fly
  const flown = useRef(new Set<string>());
  useEffect(() => {
    if (nv.end || !nv.flying) return;
    for (const id of nv.seats) {
      if (!canFly(nv, id) || flown.current.has(id)) continue;
      flown.current.add(id);
      show({ text: id === view.meId ? 'You can fly now ✈️' : `${name(id)} can fly now ✈️`, sub: 'Move to any empty point', tone: id === view.meId ? 'good' : 'info' }, 900);
    }
  }, [nv.onBoard, nv.inHand]);
  // a new game: nobody has flown yet
  useEffect(() => {
    if (!nv.last) flown.current.clear();
  }, [nv.last === null]);

  // the game's end: fireworks for a win, a line for a draw
  useEffect(() => {
    if (!nv.end) return;
    if (nv.winner) {
      const iWon = nv.winner === view.meId;
      const loser = nv.seats.find((id) => id !== nv.winner) ?? null;
      tm.later(() => {
        if (iWon) navaSfx.win();
        if (iWon) confettiAt(boardRef.current, { count: 80, spread: 1.3 });
      }, 500);
      const why =
        nv.end === 'two' ? `${name(loser)} ${loser === view.meId ? 'are' : 'is'} down to 2 gotis`
        : nv.end === 'blocked' ? `${name(loser)} ${loser === view.meId ? 'have' : 'has'} no moves left`
        : nv.end === 'resign' ? `${name(loser)} resigned`
        : nv.end === 'left' ? 'The other player left'
        : undefined;
      show({ text: iWon ? 'You win! 🎉' : `${name(nv.winner)} wins! 🎉`, sub: why, tone: iWon ? 'gold' : 'info' }, 400, 2000);
      return;
    }
    if (nv.draw) show({ text: 'It’s a draw 🤝', sub: nv.end === 'quiet' ? '50 moves with no goti taken' : nv.end === 'repetition' ? 'Same position three times' : undefined, tone: 'info' }, 400, 2000);
  }, [nv.end]);

  useEffect(() => {
    if (myTurn) sfx.turn();
  }, [myTurn, nv.step]);

  const send = async (move: NavaMoveInput) => {
    unlockSpeech();
    setBusy(true);
    const ok = await actions.gameMove({ kind: 'nava', move });
    setBusy(false);
    return ok;
  };

  let status = '';
  if (playing && nv.turnId && !nv.end) {
    const hand = nv.inHand[nv.turnId] ?? 0;
    if (!myTurn) status = removing ? `${name(nv.turnId)} is taking a goti` : `${name(nv.turnId)}'s turn`;
    else if (removing) status = nv.removeLeft > 1 ? `Take ${nv.removeLeft} of their gotis: tap a red one` : 'Take one of their gotis: tap a red one';
    else if (nv.phase === 'place') status = `Your turn: place a goti (${hand} left)`;
    else if (sel !== null) status = flyNow ? 'Fly it to any glowing point' : 'Tap where it goes';
    else status = flyNow ? 'Your turn: fly a goti anywhere ✈️' : 'Your turn: slide a goti';
  }
  const infoMine = mySeat !== null && (
    <p className="tinfo-counts">
      <span>{nv.flying ? '✈️ Flying: On' : '✈️ Flying: Off'}</span>
      <span>{`🎯 You took ${nv.taken[view.meId] ?? 0}`}</span>
      {nv.phase !== 'place' && <span>{`⏳ Quiet moves: ${nv.quiet} of ${nv.quietLimit}`}</span>}
    </p>
  );
  const tips = ['Glowing points take a goti: tap one to place', 'Tap a glowing goti, then where it goes', 'Gotis in a line of three are safe while others are left'];
  const placeOf = (id: string) => nv.places[id] ?? (nv.winner ? (id === nv.winner ? 1 : 2) : 1);
  const left = (id: string) => (nv.onBoard[id] ?? 0) + (nv.inHand[id] ?? 0);
  const nearQuiet = nv.phase === 'move' && !nv.end && nv.quiet >= nv.quietLimit - 10;
  const medal: MedalKind = nv.end ? (nv.winner ? 'win' : 'draw') : removing ? 'take' : nv.phase === 'place' ? 'place' : flyNow ? 'fly' : 'slide';
  const medalWho = nv.winner ? SEAT_NAMES[seatOf(nv.winner)] : undefined;

  return (
    <main className={cx('table lu-table pt-table pr-wide nv-table', myTurn && 'pt-my-turn', removing && 'nv-taking')} style={{ ['--turn-col' as string]: nv.turnId ? colorOf(nv.turnId) : '#fff' } as CSSProperties}>
      <NavaDefs />
      <div className="lu-room nv-room" aria-hidden />
      <div className="lu-stage pt-stage">
        <div className="nv-rug" aria-hidden />
        <div className="lu-plane pt-plane">
          <div ref={boardRef} className="nv-wood">
            <svg className="nv-frame-art" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              {[0, 90, 180, 270].map((r) => (
                <path key={r} d="M1 1H13V3.2H3.2V13H1Z" transform={`rotate(${r} 50 50)`} />
              ))}
              {[0, 90, 180, 270].map((r) => (
                <circle key={`s${r}`} cx="50" cy="1.6" r="0.9" transform={`rotate(${r} 50 50)`} />
              ))}
            </svg>
            <NavaBoard
              cells={nv.cells}
              place={removing ? [] : legal.place}
              moves={removing ? [] : legal.move}
              risk={removing ? nv.legal.remove : []}
              canTake={myTurn && !busy && removing}
              sel={sel}
              flying={myTurn && flyNow}
              last={nv.last}
              takenSeat={takenSeat}
              fresh={fresh}
              standing={standing}
              won={won}
              looks={looks}
              onPick={setSel}
              onPlace={(to) => void send({ type: 'place', to })}
              onMove={(from, to) => (setSel(null), void send({ type: 'move', from, to }))}
              onRemove={(at) => void send({ type: 'remove', at })}
            >
              <NavaMedal kind={medal} count={removing && nv.removeLeft > 1 ? nv.removeLeft : undefined} who={medalWho} />
            </NavaBoard>
          </div>
        </div>
      </div>
      {nearQuiet && (
        <p className="nv-quiet" role="status">
          <b>{`⏳ ${nv.quiet}/${nv.quietLimit}`}</b>
          <small>{`${nv.quietLimit - nv.quiet} moves to a draw`}</small>
        </p>
      )}
      {playing && mySeat !== null && !nv.end && <NavaTools onResign={() => void send({ type: 'resign' })} />}
      <Rails
        items={order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const seat = seatOf(id);
          const hand = nv.inHand[id] ?? 0;
          const took = nv.taken[id] ?? 0;
          return {
            id,
            corner: cornerOf(id),
            node: (
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={playing && id === nv.turnId && !nv.end}
                mine={id === view.meId}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={left(id)}
                bigKey={left(id)}
                label={`goti${left(id) === 1 ? '' : 's'} left`}
                turnText={removing && id === nv.turnId ? 'Taking' : 'Thinking'}
                myTurnText={removing && id === nv.turnId ? 'Take one!' : undefined}
                skin={cx('nv-seat', `nv-s${seat}`)}
                chip
                chipName={SEAT_NAMES[seat]}
                icon={<NavaChip seat={seat} look={looks[seat]} />}
              >
                <div className="nv-seat-extra">
                  {hand > 0 && (
                    <span className="nv-hand-row">
                      <small>{`${hand} to place`}</small>
                      <NavaTray seat={seat} n={hand} look={looks[seat]} />
                    </span>
                  )}
                  {canFly(nv, id) && !nv.end && <span className="nv-fly-pill">✈️ Flying</span>}
                  <span className="nv-took">
                    <small>{`🎯 Took ${took}`}</small>
                    <NavaTaken seat={1 - seat} n={took} look={looks[1 - seat]} />
                  </span>
                </div>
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
        leaveWhat="Your opponent wins"
        kickWhat="The game stops"
        watchNote="👀 Watching · you'll play next game"
        myIcon={mySeat !== null ? <NavaChip seat={mySeat} look={looks[mySeat]} /> : undefined}
        youAre={mySeat !== null ? { color: SEAT_COLORS[mySeat], name: SEAT_NAMES[mySeat] } : undefined}
        over={
          overReady && (
            <PartyOver
              view={view}
              ids={order}
              placeOf={placeOf}
              colorOf={colorOf}
              line={(id) => (nv.draw ? `${SEAT_NAMES[seatOf(id)]} · draw` : `${SEAT_NAMES[seatOf(id)]} · took ${nv.taken[id] ?? 0}`)}
              onNext={() => base.setOverSeen(true)}
            >
              <NavaRecap nv={nv} name={name} looks={looks} />
            </PartyOver>
          )
        }
      />
    </main>
  );
}
