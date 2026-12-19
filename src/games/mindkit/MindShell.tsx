// The coin-pile mind table (landscape): a dark room, a walnut table with green felt between the two player cards, the move dock under the felt
// With 3–4 players (teams, knockout) the cards sit two to a rail; formats.tsx and sides.ts hold what changes
import '../../styles/land-ludo.css';
import '../../styles/land-ludo-hud.css';
import '../../styles/land-ludo-over.css';
import '../../styles/land-party.css';
import '../../styles/land-party-rails.css';
import '../../styles/land-mind.css';
import '../../styles/land-mind-coins.css';
import '../../styles/land-mind-games.css';
import '../../styles/land-mind-sides.css';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useTurnEndsAt } from '../../components/TurnTimer';
import { cx } from '../../lib/cards';
import { confettiAt } from '../../lib/motion';
import { useOverHold } from '../../lib/overHold';
import { sfx } from '../../lib/sounds';
import type { TableProps } from '../registry';
import { PartyChrome } from '../turnkit/PartyChrome';
import { PartyOver } from '../turnkit/PartyOver';
import { Rails, RailSeat } from '../turnkit/RailSeat';
import { seatParts, sideInfo, useSideBanners, winBanner } from './formats';
import { sideLeave, sideLine, sideStatus, sideTip, TEAM_COLOR_NAMES, TEAM_COLORS } from './sides';
import { mindSfx } from './sounds';
import type { Mind, MindCore } from './useMind';

interface Props extends TableProps {
  m: Mind;
  g: MindCore;
  /** css name of the game (mk-<kind>) */
  kind: string;
  /** the one-line rule reminder on the felt */
  rule: string;
  board: ReactNode;
  /** my move controls; the last move line shows when there are none */
  dock: ReactNode;
  /** what the last move did, in words ("Priya took 3 from pile 2") */
  lastLine: string | null;
  /** what I should do now (status pill and the turn banner's small line) */
  prompt: string;
  /** what they're doing, e.g. "is taking coins" */
  doing: string;
  infoLines: string[];
  tips: string[];
  /** the podium line for the winner and the other player */
  winLine: string;
  loseLine: string;
  recap?: ReactNode;
}

export function MindShell({ view, actions, auth, notes = [], m, g, kind, rule, board, dock, lastLine, prompt, doing, infoLines, tips, winLine, loseLine, recap }: Props) {
  const { me, playing, name, colorOf, cornerOf, bubbleOf, show, order, tm, sides: s } = m;
  const turnEndsAt = useTurnEndsAt(view);
  const feltRef = useRef<HTMLDivElement>(null);
  // the finished felt stays while the last move lands, then the podium
  const overReady = useOverHold(view, m.fresh);
  const people = [...view.players, ...view.leftPlayers];
  const leftIds = view.leftPlayers.map((p) => p.id);
  const left = (id: string) => leftIds.includes(id) || s.hasLeft(id);

  useEffect(() => {
    if (!m.myTurn) return;
    sfx.turn();
    show({ text: 'Your turn', sub: prompt, tone: 'good' }, 250, 1300);
  }, [m.myTurn]);

  // a move made for me when my time ran out (not one from before the table opened)
  const openSeq = useRef(g.last?.seq);
  useEffect(() => {
    if (g.last?.seq === openSeq.current) return;
    if (g.last?.auto && g.last.playerId === view.meId) actions.toast("⏰ Time's up: a move was made for you");
  }, [g.last?.seq]);

  // after the turn banner, so a fresh deal's banner wins ("You go first")
  useSideBanners(view, g, m);

  useEffect(() => {
    if (view.phase !== 'over' || view.stopped || !s.done) return;
    const iWon = s.won(view.meId);
    tm.later(() => mindSfx.win(), 450);
    if (iWon) tm.later(() => confettiAt(feltRef.current, { count: 70, spread: 1.2 }), 600);
    show(winBanner(view, g, m, winLine), 650, 1800);
  }, [view.phase, s.done]);

  const status = sideStatus(s, { playing, turnId: g.turnId, myTurn: m.myTurn, prompt, line: (id) => `${name(id)} ${doing}` });
  const over = view.phase === 'over';
  const placeOf = s.placeOf;
  const overLine = (id: string) => (s.duel ? (s.won(id) ? winLine : left(id) ? 'Left the game' : loseLine) : sideLine(s, id, left(id)));
  const leave = sideLeave(s);
  // the format on the felt: the knockout round, or the two teams
  const badge = s.ko ? `Round ${g.round}` : s.teams ? '🔵 vs 🟠' : null;
  const quiet = over ? '' : s.ko && g.round > 1 ? `Round ${g.round} · fresh piles` : 'No moves yet';

  return (
    <main
      className={cx('table lu-table pt-table pr-wide mk-table', `mk-${kind}`, `mk-fmt-${s.format}`, m.myTurn && 'pt-my-turn')}
      style={{ ['--turn-col' as string]: g.turnId ? colorOf(g.turnId) : '#fff', ['--me' as string]: colorOf(view.meId) } as CSSProperties}
    >
      <div className="lu-room mk-room" aria-hidden />
      <div className="mk-stage">
        <div ref={feltRef} className={cx('mk-felt', m.live && 'live')}>
          <p className="mk-rule">
            {badge && <b className="mk-round">{badge}</b>}
            {rule}
          </p>
          {/* a new knockout deal remounts the board: fresh coin sizes, the piles drop in */}
          <div key={g.round} className={cx('mk-deal', s.dealt && 'dealt')}>
            {board}
          </div>
          <div className="mk-dock">
            {dock ??
              (lastLine ? (
                <p key={g.last?.seq} className="mk-last" style={{ '--mc': colorOf(g.last?.playerId) } as CSSProperties}>
                  {lastLine}
                </p>
              ) : (
                <p className="mk-last quiet">{quiet}</p>
              ))}
          </div>
        </div>
      </div>
      <Rails
        items={order.map((id) => {
          const pl = view.players.find((x) => x.id === id);
          const turn = playing && id === g.turnId && !s.done;
          const place = over && !view.stopped ? placeOf(id) : 0;
          const p = seatParts(m, id, place);
          const t = s.teamOf(id);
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
                out={left(id) || (s.knocked(id) && !place)}
                bubble={bubbleOf(id)}
                turnEndsAt={turnEndsAt}
                turnSec={view.config.turnSec}
                onTap={pl && pl.id !== view.meId ? () => m.setTarget(pl.id) : undefined}
                big={p.big}
                bigKey={p.bigKey}
                label={p.label}
                turnText="Thinking"
                myTurnText="Your move!"
                skin={cx('mk-seat', t !== null && `mk-team-${t}`, id === s.myPartner && 'mk-my-partner', s.finished(id) && !place && 'mk-done')}
                chip
                chipName={t === null ? undefined : TEAM_COLOR_NAMES[t]}
              >
                {p.extra}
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
        base={m.base}
        status={status}
        mine={m.myTurn}
        infoMine={
          me && (
            <div className="mk-info">
              <p className="tinfo-counts">
                {[...sideInfo(view, m), ...infoLines].map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </p>
            </div>
          )
        }
        tips={[...sideTip(s), ...tips]}
        leaveWhat={leave?.leave ?? 'Your opponent wins'}
        kickWhat={leave?.kick ?? 'You win this game'}
        watchNote="👀 Watching · you'll play next game"
        youAre={s.myTeam === null ? undefined : { color: TEAM_COLORS[s.myTeam], name: TEAM_COLOR_NAMES[s.myTeam] }}
        over={
          overReady && (
            <PartyOver view={view} ids={order} placeOf={placeOf} colorOf={colorOf} line={overLine} onNext={() => m.setOverSeen(true)}>
              {!view.stopped && (
                <div className="mk-recap">
                  {recap}
                  <p>
                    <span>{g.moves === 1 ? '🔁 1 move played' : `🔁 ${g.moves} moves played`}</span>
                    {s.ko && g.round > 1 && <span>{`🔄 ${g.round} rounds`}</span>}
                    {lastLine && (
                      <span>
                        {'🏁 '}
                        {lastLine}
                      </span>
                    )}
                  </p>
                </div>
              )}
            </PartyOver>
          )
        }
      />
    </main>
  );
}
