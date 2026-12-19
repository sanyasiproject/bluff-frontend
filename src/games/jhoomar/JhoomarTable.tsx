// The Jhoomar table: players' cards on the left, the chandelier in the middle, the pick, the log and Snip on the right
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-jhoomar-board.css';
import '../../styles/land-jhoomar.css';
import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { MEDALS } from '../../lib/common';
import { useOverHold } from '../../lib/overHold';
import { unlockSpeech } from '../../lib/speech';
import { useTapAgainToPlace } from '../../lib/tapPlace';
import type { JhoomarView } from '../../types';
import type { TableProps } from '../registry';
import { usePartyBase, useSeatOrder } from '../turnkit/base';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { RailSeat } from '../turnkit/RailSeat';
import { JhoomarBoard } from './JhoomarBoard';
import { BeadIcon } from './bits';
import { jhoomarSfx } from './sounds';
import { useJhoomar } from './useJhoomar';
import { seatColor, seatColorName } from './logic';

export function JhoomarTable(props: TableProps) {
  const jv = props.view.plugged?.kind === 'jhoomar' ? props.view.plugged.jhoomar : null;
  if (!jv) {
    return (
      <main className="screen center-screen">
        <p className="muted">Hanging the chandelier…</p>
      </main>
    );
  }
  return <JhoomarInner {...props} jv={jv} />;
}

function JhoomarInner({ view, actions, bubbles, auth, notes = [], jv }: TableProps & { jv: JhoomarView }) {
  const order = useSeatOrder(view, jv.seats);
  const base = usePartyBase(view, bubbles, order);
  const { playing, name, bubbleOf, show } = base;
  const colorOf = (id: string | null | undefined) => seatColor(Math.max(0, jv.seats.indexOf(id ?? '')));
  const turnEndsAt = useTurnEndsAt(view);
  const overReady = useOverHold(view, false, 2600);
  const [again] = useTapAgainToPlace();
  const j = useJhoomar({
    view,
    jv,
    name,
    again,
    send: (move) => {
      unlockSpeech();
      return actions.gameMove({ kind: 'jhoomar', move });
    },
    banner: (text, sub, tone) => show({ text, sub, tone }, 450, 1700),
    toast: actions.toast,
    sounds: jhoomarSfx,
  });
  const { meId, seated, myTurn, sel, preview, ghost, legalSet, lastcut, log } = j;
  const people = [...view.players, ...view.leftPlayers];
  const plainName = (id: string) => people.find((p) => p.id === id)?.name ?? 'Someone';
  const boardRef = useRef<HTMLDivElement>(null);

  // a short banner when my turn starts
  const prevTurn = useRef(false);
  useEffect(() => {
    if (myTurn && !prevTurn.current) jhoomarSfx.turn();
    if (myTurn && !prevTurn.current) show({ text: 'Your turn', sub: lastcut ? 'Keep a cut in hand for later' : 'Snip a glowing thread by your bead', tone: 'good' }, 500, 1300);
    prevTurn.current = myTurn;
  }, [myTurn]);

  const tips = lastcut
    ? ['Cuts that drop nothing keep your threads for later', 'Make the rival run out of threads first', 'A bead on two threads gives you two cuts']
    : ['Gold beads are worth 2 in your basket', 'A bead held by two threads is safe from one snip', 'Quiet snips that drop nothing keep your big cuts for later', 'Each of your beads still hanging at the end scores 1'];
  const placeOf = (id: string) => jv.places[id] ?? order.length;
  const overLine = (id: string) => (lastcut ? (jv.winnerIds.includes(id) ? 'Made the last cut' : 'No thread left to cut') : `🧺 ${jv.basket[id] ?? 0} + 📿 ${jv.hanging[id] ?? 0}`);
  const alive = useMemo(() => jv.beads.filter((b) => b.alive).length, [jv.beads]);
  const infoMine = (
    <div className="jm-info">
      <p className="tinfo-counts">
        <span>{`📿 ${alive} beads hanging`}</span>
        <span>{`✂️ ${jv.moves} snips played`}</span>
        {lastcut && <span>⚔️ Last cut: the last cut wins</span>}
      </p>
    </div>
  );

  let body;
  if (jv.over) {
    body = <p className="jm-hint">{lastcut ? 'The last cut decided it' : 'Basket plus beads still hanging'}</p>;
  } else if (myTurn) {
    body = (
      <>
        <p className="jm-hint">{sel === null ? 'Tap a glowing thread to see what falls' : again ? 'Tap it again or press Snip' : 'Press Snip to cut it'}</p>
        {preview && (
          <div className="jm-pick">
            <span className="jm-pick-row">
              <BeadIcon seat={1} size={14} />
              <b>{preview.rival}</b>
              <BeadIcon seat={-1} size={14} />
              <b>{preview.gold}</b>
              <BeadIcon seat={j.mySeat} size={14} mine />
              <b>{preview.own}</b>
            </span>
            <small>{j.previewText}</small>
          </div>
        )}
        <button type="button" className="btn primary block jm-go" disabled={sel === null || j.busy} onClick={j.snipSel}>
          ✂️ Snip
        </button>
      </>
    );
  } else {
    body = <p className="jm-hint">{seated ? 'Wait for your turn. Your beads have a white ring' : 'Watching the chandelier'}</p>;
  }

  return (
    <main className={cx('table lu-table pt-table pr-wide jm-table', myTurn && 'pt-my-turn')} style={{ '--turn-col': jv.turnId ? colorOf(jv.turnId) : '#f6c453' } as CSSProperties}>
      <div className="lu-room jm-room" aria-hidden />
      <div className="jm-layout">
        <aside className="jm-seats" data-n={order.length}>
          {order.map((id) => {
            const pl = view.players.find((x) => x.id === id);
            const mine = id === meId;
            const out = jv.out.includes(id);
            const place = jv.places[id];
            const big = jv.over ? (place ? (MEDALS[place - 1] ?? `${place}th`) : '–') : out ? '👋' : (jv.scores[id] ?? 0);
            const seat = jv.seats.indexOf(id);
            return (
              <RailSeat
                key={id}
                player={pl}
                goneName={people.find((x) => x.id === id)?.name}
                color={colorOf(id)}
                turn={playing && jv.turnId === id}
                mine={mine}
                out={out && !jv.over}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && !mine ? () => base.setTarget(pl.id) : undefined}
                big={big}
                bigKey={String(big)}
                label={jv.over || out ? undefined : lastcut ? 'cuts' : 'points'}
                turnText="Snipping"
                myTurnText="Your snip!"
                skin="jm-seat"
                chip={order.length < 4}
                icon={<BeadIcon seat={seat} size={18} />}
              >
                {!lastcut && (
                  <span className="jm-row">
                    <span title="Snips left">{`✂️ ${jv.snipsLeft?.[id] ?? 0}`}</span>
                    <span title="Basket">{`🧺 ${jv.basket[id] ?? 0}`}</span>
                    <span title="Beads hanging">{`📿 ${jv.hanging[id] ?? 0}`}</span>
                  </span>
                )}
              </RailSeat>
            );
          })}
        </aside>
        <div className="jm-board jm-stage" ref={boardRef}>
          <JhoomarBoard
            cols={jv.cols}
            rows={jv.rows}
            beads={jv.beads}
            threads={jv.threads}
            mySeat={seated ? j.mySeat : -1}
            legal={legalSet}
            sel={sel}
            ghost={ghost}
            last={jv.last ? { thread: jv.last.thread, fell: jv.last.fell, key: String(jv.last.seq) } : null}
            nameOfSeat={(s) => (s === j.mySeat ? 'your' : `${plainName(jv.seats[s])}'s`)}
            onTap={myTurn ? j.tap : undefined}
            label="Chandelier"
          />
        </div>
        <aside className="jm-side">
          <p className="jm-legend">
            <BeadIcon seat={-1} size={14} /> Gold = 2 · rival bead = 1
          </p>
          <div className="jm-act">{body}</div>
          {log.length > 0 && (
            <div className="jm-log" aria-live="polite">
              {log.map((l) => (
                <p key={l.key}>{l.text}</p>
              ))}
            </div>
          )}
        </aside>
      </div>
      <PartyChrome
        view={view}
        actions={actions}
        auth={auth}
        notes={notes}
        base={base}
        status={j.status}
        mine={myTurn}
        infoMine={infoMine}
        tips={tips}
        leaveWhat="Your beads stay on the chandelier for others to drop"
        kickWhat="Their beads stay on the chandelier"
        watchNote="👀 Watching · you'll play next game"
        myIcon={<BeadIcon seat={j.mySeat} size={20} />}
        youAre={seated ? { color: colorOf(meId), name: seatColorName(j.mySeat) } : undefined}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={(id) => colorOf(id)} line={overLine} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && <p className="jm-over-line">{`✂️ ${jv.moves} snips · 📿 ${alive} beads still hanging`}</p>}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
