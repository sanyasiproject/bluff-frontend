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
import { TEAM_COLOR_NAMES, TEAM_COLORS, TEAM_MARKS } from '../mindkit/sides';
import { beadColor, jhoomarTeamResult, seatColor, seatColorName } from './logic';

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
  // 2v2: seats and beads in their team's colour
  const teams = !!jv.teams;
  const colorOf = (id: string | null | undefined) => {
    const s = Math.max(0, jv.seats.indexOf(id ?? ''));
    return teams ? TEAM_COLORS[s % 2] : seatColor(s);
  };
  const paint = (owner: number) => beadColor(owner, teams);
  const iconOf = (seat: number) => (teams ? seat % 2 : seat);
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
  // 2v2: the basket is the player's own share (the team line under the podium has the rest)
  const overLine = (id: string) => (lastcut ? (jv.winnerIds.includes(id) ? 'Made the last cut' : 'No thread left to cut') : teams ? `🧺 own ${jv.basket[id] ?? 0}` : `🧺 ${jv.basket[id] ?? 0} + 📿 ${jv.hanging[id] ?? 0}`);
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
              <BeadIcon seat={teams ? 1 - j.myColour : 1} size={14} color={teams ? paint(1 - j.myColour) : undefined} />
              <b>{preview.rival}</b>
              <BeadIcon seat={-1} size={14} />
              <b>{preview.gold}</b>
              <BeadIcon seat={iconOf(j.mySeat)} size={14} mine color={teams ? paint(j.myColour) : undefined} />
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
          {jv.teams && jv.teamScores && (
            <p className="jm-teambar">
              {([0, 1] as const).map((t) => (
                <span key={t} className={cx('jm-tb', jv.teamScores![t] > jv.teamScores![1 - t] && 'lead')} style={{ '--tc': TEAM_COLORS[t] } as CSSProperties}>
                  <i aria-hidden>{TEAM_MARKS[t]}</i>
                  <b>{jv.teamScores![t]}</b>
                </span>
              ))}
            </p>
          )}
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
                label={jv.over || out ? undefined : lastcut ? 'cuts' : teams ? `${TEAM_MARKS[seat % 2]} points` : 'points'}
                turnText="Snipping"
                myTurnText="Your snip!"
                skin="jm-seat"
                chip={order.length < 4}
                icon={<BeadIcon seat={iconOf(seat)} size={18} color={teams ? paint(seat % 2) : undefined} />}
              >
                {!lastcut && (
                  <span className="jm-row">
                    <span title="Snips left">{`✂️ ${jv.snipsLeft?.[id] ?? 0}`}</span>
                    <span title="Basket">{teams ? `🧺 own ${jv.basket[id] ?? 0}` : `🧺 ${jv.basket[id] ?? 0}`}</span>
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
            mySeat={seated ? j.myColour : -1}
            legal={legalSet}
            sel={sel}
            ghost={ghost}
            last={jv.last ? { thread: jv.last.thread, fell: jv.last.fell, key: String(jv.last.seq) } : null}
            nameOfSeat={(s) => (teams ? (s === j.myColour ? 'your' : `${TEAM_MARKS[s % 2]}'s`) : s === j.mySeat ? 'your' : `${plainName(jv.seats[s])}'s`)}
            colorOf={paint}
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
        myIcon={<BeadIcon seat={iconOf(j.mySeat)} size={20} color={teams ? paint(j.myColour) : undefined} />}
        youAre={seated ? { color: colorOf(meId), name: teams ? TEAM_COLOR_NAMES[j.mySeat % 2] : seatColorName(j.mySeat) } : undefined}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={(id) => colorOf(id)} line={overLine} onNext={() => base.setOverSeen(true)}>
              {!view.stopped && jhoomarTeamResult(jv) && <p className="jm-over-line jm-over-team">{jhoomarTeamResult(jv)}</p>}
              {!view.stopped && <p className="jm-over-line">{`✂️ ${jv.moves} snips · 📿 ${alive} beads still hanging`}</p>}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
