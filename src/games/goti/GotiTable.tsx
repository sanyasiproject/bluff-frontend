// The Goti Kood table: a wooden checkers board filling the height, White and Black on the rails, draw and resign by the board
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-goti.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { confettiAt } from '../../lib/motion';
import { sfx } from '../../lib/sounds';
import { unlockSpeech } from '../../lib/speech';
import type { GotiMoveInput, GotiSide, GotiView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { useOverHold } from '../../lib/overHold';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat } from '../turnkit/RailSeat';
import { GotiChip, GotiDefs, GotiTray } from './GotiArt';
import { GotiBoard } from './GotiBoard';
import { gotiLooks } from './designs';
import { GotiRecap } from './GotiRecap';
import { DrawAsk, GotiTools } from './GotiTools';
import { countOf, finished, isCapture, SIDE_COLORS, SIDE_NAMES, STYLE_NAMES } from './lib';
import { gotiSfx } from './sounds';
import { useHops } from './useHops';
import { useTimeouts } from '../../lib/useTimeouts';

export function GotiTable(props: TableProps) {
  const gv = props.view.plugged?.kind === 'goti' ? props.view.plugged.goti : null;
  if (!gv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Setting out the gotis…</p>
      </main>
    );
  }
  return <GotiInner {...props} gv={gv} />;
}

function GotiInner({ view, actions, bubbles, auth, notes = [], gv }: TableProps & { gv: GotiView }) {
  const order = useSeatOrder(view, [gv.white, gv.black]);
  // cleared on unmount, so no sound or effect fires after leaving
  const tm = useTimeouts();
  const base = usePartyBase(view, bubbles, order);
  const { me, playing, name, cornerOf, bubbleOf, show } = base;
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState<number[]>([]);
  // the move count when I last offered a draw: one offer per own move
  const [offeredAt, setOfferedAt] = useState<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const turnEndsAt = useTurnEndsAt(view);
  const sideOfId = (id: string | null | undefined): GotiSide => (id === gv.black ? 'b' : 'w');
  const mySide: GotiSide | null = me && (view.meId === gv.white || view.meId === gv.black) ? sideOfId(view.meId) : null;
  const colorOf = (id: string | null | undefined) => SIDE_COLORS[sideOfId(id)];
  const myTurn = playing && !!mySide && gv.turnId === view.meId && !gv.end;
  const people = [...view.players, ...view.leftPlayers];
  // each side's goti design, as its player picked it (everyone sees it)
  const looks = gotiLooks(view.players, gv);
  const legal = myTurn && !busy ? gv.legal : [];
  const anyCapture = useMemo(() => gv.legal.some((p) => isCapture(gv.cells, gv.size, p)), [gv.legal, gv.cells]);
  const must = useMemo(() => new Set(myTurn && gv.mustCapture && anyCapture ? gv.legal.map((p) => p[0]) : []), [myTurn, gv.mustCapture, anyCapture, gv.legal]);
  const longest = useMemo(() => Math.max(0, ...gv.legal.map((p) => p.length - 1)), [gv.legal]);
  const theirOffer = playing && !!mySide && !!gv.drawOffer && gv.drawOffer !== view.meId;
  const myOffer = playing && gv.drawOffer === view.meId;

  const { hops, crown } = useHops(gv, (crowned) => {
    const last = gv.last;
    if (!last) return;
    const mine = last.playerId === view.meId;
    if (crowned && !gv.end) show({ text: mine ? 'King! 👑' : `${name(last.playerId)} gets a king 👑`, tone: mine ? 'gold' : 'info' });
    else if (last.captured.length >= 3 && !gv.end) show({ text: mine ? `${last.captured.length} in one go! 🔥` : `${name(last.playerId)} takes ${last.captured.length} in one go! 🔥`, tone: mine ? 'good' : 'red' });
  });
  // the podium waits for the last move's hops
  const overReady = useOverHold(view, !!hops);

  // a fresh move clears my half-picked path
  useEffect(() => setSel([]), [gv.last?.seq, gv.turnId]);
  // a new game: no offer made yet
  useEffect(() => {
    if (!gv.last) setOfferedAt(null);
  }, [gv.last === null]);

  // the game's end: fireworks for a win, a line for a draw
  useEffect(() => {
    if (!gv.end) return;
    const ms = gv.end === 'nomoves' && gv.last ? 300 + gv.last.path.length * 230 : 200;
    if (gv.winner) {
      const iWon = gv.winner === view.meId;
      tm.later(() => {
        if (iWon) gotiSfx.win();
        if (iWon) confettiAt(boardRef.current, { count: 70, spread: 1.2 });
      }, ms);
      const why = gv.end === 'resign' ? `${name(gv.winner === gv.white ? gv.black : gv.white)} resigned` : gv.end === 'left' ? 'The other player left' : undefined;
      show({ text: iWon ? 'You win! 🎉' : `${name(gv.winner)} wins! 🎉`, sub: why, tone: iWon ? 'gold' : 'info' }, ms);
      return;
    }
    if (gv.draw) show({ text: 'It’s a draw 🤝', tone: 'info' }, ms);
  }, [gv.end]);

  useEffect(() => {
    if (myTurn) sfx.turn();
  }, [myTurn]);

  // a draw offer for me: a soft chime
  useEffect(() => {
    if (theirOffer) gotiSfx.offer();
  }, [theirOffer]);

  const send = async (move: GotiMoveInput) => {
    unlockSpeech();
    setBusy(true);
    const ok = await actions.gameMove({ kind: 'goti', move });
    setBusy(false);
    return ok;
  };
  const land = (at: number) => {
    const path = [...sel, at];
    const done = finished(gv.legal, path);
    if (done) {
      setSel([]);
      void send({ type: 'move', path: done });
    } else setSel(path);
  };
  const offerDraw = async () => {
    if (await send({ type: 'drawOffer' })) setOfferedAt(gv.moves);
  };

  let status = '';
  if (playing && gv.turnId && !gv.end) {
    if (!myTurn) status = `${name(gv.turnId)}'s turn`;
    else if (sel.length > 1) status = 'Keep jumping';
    else if (must.size) status = gv.style === 'international' && longest > 1 ? `You must capture: take ${longest}` : 'You must capture';
    else status = sel.length ? 'Tap where it goes' : 'Your turn: move a goti';
  }
  const infoMine = mySide && (
    <p className="tinfo-counts">
      <span>{`🏁 ${STYLE_NAMES[gv.style]}`}</span>
      <span>{gv.mustCapture ? 'Must capture: Yes' : 'Must capture: No'}</span>
      <span>{`⚔️ You took ${gv.taken[mySide]}`}</span>
      <span>{`⏳ Quiet moves: ${gv.quiet} of ${gv.quietLimit}`}</span>
    </p>
  );
  const tips = ['Glowing gotis can move: tap one, then tap where it lands', 'A chain of jumps is one move: tap each landing in order', 'Kings are crowned on the far row'];
  const placeOf = (id: string) => (gv.winner ? (id === gv.winner ? 1 : 2) : 1);
  const left = (id: string) => countOf(gv.cells, sideOfId(id));
  const flip = mySide === 'b';

  return (
    <main className={cx('table lu-table pt-table pr-wide gt-table', myTurn && 'pt-my-turn', gv.end && 'gt-over')} style={{ ['--turn-col' as string]: gv.turnId ? colorOf(gv.turnId) : '#fff' } as CSSProperties}>
      <GotiDefs />
      <div className="lu-room gt-room" aria-hidden />
      <div className="lu-stage pt-stage">
        <div className="lu-plane pt-plane">
          <div ref={boardRef} className={cx('gt-wood', gv.size >= 10 && 'big')}>
            <GotiBoard
              size={gv.size}
              cells={gv.cells}
              flip={flip}
              legal={legal}
              sel={sel}
              must={must}
              last={gv.last}
              hops={hops}
              crown={crown}
              won={gv.end && !hops ? (gv.winner ? sideOfId(gv.winner) : 'draw') : null}
              looks={looks}
              onPiece={(at) => setSel([at])}
              onLand={land}
              onClear={() => setSel([])}
            />
          </div>
        </div>
      </div>
      {playing && mySide && !gv.end && (
        <GotiTools
          myTurn={myTurn && !busy}
          offered={myOffer || offeredAt === gv.moves}
          waiting={myOffer}
          onOffer={() => void offerDraw()}
          onResign={() => void send({ type: 'resign' })}
        />
      )}
      {theirOffer && !gv.end && <DrawAsk who={name(gv.drawOffer)} onAnswer={(yes) => void send({ type: 'drawAnswer', yes })} />}
      <Rails
        items={order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const side = sideOfId(id);
          return {
            id,
            corner: cornerOf(id),
            node: (
              <RailSeat
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={playing && id === gv.turnId && !gv.end}
                mine={id === view.meId}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => base.setTarget(pl.id) : undefined}
                big={left(id)}
                bigKey={left(id)}
                label={`goti${left(id) === 1 ? '' : 's'} left`}
                turnText="Thinking"
                chip
                chipName={SIDE_NAMES[side]}
                icon={<GotiChip side={side} look={looks[side]} />}
              >
                <GotiTray side={side === 'w' ? 'b' : 'w'} n={gv.taken[side]} max={gv.size >= 10 ? 10 : 8} look={looks[side === 'w' ? 'b' : 'w']} />
                {gv.drawOffer === id && !gv.end && <span className="gt-offer-pill">🤝 Offers a draw</span>}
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
        myIcon={mySide ? <GotiChip side={mySide} look={looks[mySide]} /> : undefined}
        youAre={mySide ? { color: SIDE_COLORS[mySide], name: SIDE_NAMES[mySide] } : undefined}
        over={
          overReady && (
            <PartyOver
              view={view}
              ids={order}
              placeOf={placeOf}
              colorOf={colorOf}
              line={(id) => (gv.draw ? `${SIDE_NAMES[sideOfId(id)]} · draw` : `${SIDE_NAMES[sideOfId(id)]} · took ${gv.taken[sideOfId(id)]}`)}
              onNext={() => base.setOverSeen(true)}
            >
              <GotiRecap gv={gv} looks={looks} />
            </PartyOver>
          )
        }
      />
    </main>
  );
}
