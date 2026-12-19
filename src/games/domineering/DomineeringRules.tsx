// Domineering rules: little boards (down, across, the ghost, no room, 2 vs 2, an L corner), then the short lines, 2 vs 2, L corners with their 4 turns, Both ways, the lobby options and the controls
import '../../styles/land-coinrow-ui.css';
import '../../styles/land-domineering.css';
import '../../styles/land-domineering-ui.css';
import type { CSSProperties, ReactNode } from 'react';
import { PARTY_COLORS } from '../../types';
import { DomBoard, type DomDir } from './DomBoard';
import { DOM_TURNS, DomL } from './DomL';
import { TEAM_SEAT_COLORS } from './domTeams';

export const DOM_RULES = [
  'Two players share a square board. One lays dominoes down (standing up), the other across (lying flat).',
  'A domino covers two empty squares side by side, in your own direction only.',
  'Down moves first, then you take turns.',
  'If there is no room for your domino on your turn, you lose.',
  'So the player who lays the last domino that fits wins.',
];
/** 4 players: 2 vs 2 */
export const DOM_TEAMS = [
  'Play with 2 players, or 4 in 2 vs 2 (Teams on in the lobby).',
  'Partners sit opposite, 🔵 against 🟠. Both partners lay the same way: one team down ↕, the other across ↔.',
  'Turns go 🔵, 🟠, 🔵, 🟠, so partners take turns in turn.',
  'If a player has no room on their turn, their team loses and both partners of the other team win.',
  'If someone leaves, their partner plays on alone.',
];
/** + L corners on in the lobby */
export const DOM_CORNERS = [
  'With + L corners on in the lobby, you may lay an L corner instead of your domino.',
  'An L corner covers 3 empty squares of a 2 × 2 box, turned any of the 4 ways.',
  'Both sides may lay L corners. Your domino still goes only your way.',
  "If you can't lay a domino or an L corner on your turn, you lose.",
  'Moves left counts dominoes and L corners.',
];
/** Directions: Both ways on in the lobby */
export const DOM_BOTH = [
  'With Directions: Both ways in the lobby, everyone may lay a domino down ↕ or across ↔.',
  'Pick Down ↕ or Across ↔ by the board, then tap a square. No room either way on your turn? You lose.',
];
const OPTIONS = [
  'Board: 6 × 6, 7 × 7 or 8 × 8 squares.',
  "Host lays: Random, Down (Down moves first) or Across. With Random, the last game's loser lays down on Play again.",
  'Directions: Own way (one side down ↕, the other across ↔) or Both ways (everyone may lay down or across).',
  'Pieces: Dominoes, or + L corners (lay an L corner instead of a domino).',
  'Teams: 2 vs 2 with 4 players.',
];
const CONTROLS = [
  'Tap a square to see a ghost domino, then press Place to lay it.',
  'Tap again to place (beside Place): On lets a second tap on the ghost lay it too. This phone keeps your choice.',
  'With L corners on, pick Domino or L corner by the board; ⟳ Turn turns the L.',
  'Dark squares are ones your domino can no longer cover.',
  'Moves left counts the spots each player could still use.',
];

const C = [PARTY_COLORS[0], PARTY_COLORS[1]];
const DIRS: DomDir[] = ['down', 'across'];
// 2 vs 2: team colours (blue, orange; darker for the second partner), partners (seats 1 & 3, 2 & 4) share a way
const C4 = [...TEAM_SEAT_COLORS];
const DIRS4: DomDir[] = ['down', 'across', 'down', 'across'];
const E = -1;
// an L each (seat 1's top right, seat 0's bottom right) beside a domino each
const L_CELLS = [E, 0, 1, 1, E, 0, 1, E, 1, 1, 0, 0, E, E, E, 0];
const L_LAID = [
  { seat: 0, cells: [1, 5] },
  { seat: 1, cells: [2, 3, 6] },
  { seat: 0, cells: [10, 11, 15] },
  { seat: 1, cells: [8, 9] },
];

function Pic({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <figure className="cnr-rule-pic">
      {children}
      <figcaption>
        {title}
        <small>{sub}</small>
      </figcaption>
    </figure>
  );
}

const Mini = ({ cells, ghost, stuck }: { cells: number[]; ghost?: number; stuck?: number }) => (
  <DomBoard mini size={4} cells={cells} colors={C} dirs={DIRS} last={null} live={false} myDir="down" mySeat={0} ghost={ghost} stuck={stuck} />
);

export function DomineeringRules() {
  return (
    <div className="dmn-rules">
      <div className="dmn-rules-pics">
        <Pic title="Down ↕" sub="stands up and down">
          <Mini cells={[E, 0, E, E, E, 0, E, E, E, E, E, E, E, E, E, E]} />
        </Pic>
        <Pic title="Across ↔" sub="lies left to right">
          <Mini cells={[E, 0, E, E, E, 0, E, E, 1, 1, E, E, E, E, E, E]} />
        </Pic>
        <Pic title="Tap: a ghost" sub="then press Place">
          <Mini cells={[E, 0, E, E, E, 0, E, E, 1, 1, E, E, E, E, E, E]} ghost={10} />
        </Pic>
        <Pic title="No room? You lose" sub="Across can't fit one">
          <Mini cells={[0, 0, 1, 1, 0, 0, 1, 1, 0, 0, E, 0, 0, 0, E, 0]} stuck={1} />
        </Pic>
        <Pic title="2 vs 2" sub="🔵 down, 🟠 across">
          <DomBoard mini size={4} cells={[E, 0, E, 2, E, 0, E, 2, 1, 1, E, E, E, E, 3, 3]} colors={C4} dirs={DIRS4} last={null} live={false} myDir="down" mySeat={0} />
        </Pic>
        <Pic title="L corner" sub="3 squares, any way round">
          <DomBoard mini size={4} cells={L_CELLS} laid={L_LAID} colors={C} dirs={DIRS} last={null} live={false} myDir="down" mySeat={0} />
        </Pic>
      </div>
      <ul>
        {DOM_RULES.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <section className="cnr-sec">
        <h4>4 players: 2 vs 2</h4>
        {DOM_TEAMS.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
      <section className="cnr-sec">
        <h4>L corners</h4>
        <div className="dmn-turns" aria-hidden>
          {DOM_TURNS.map((k) => (
            <span key={k} className="dmn-turn" style={{ '--dc': C[0] } as CSSProperties}>
              <i />
              <i />
              <i />
              <i />
              <DomL corner={k} />
            </span>
          ))}
        </div>
        {DOM_CORNERS.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
      <section className="cnr-sec">
        <h4>Both ways</h4>
        {DOM_BOTH.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
      <section className="cnr-sec">
        <h4>Lobby options</h4>
        {OPTIONS.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
      <section className="cnr-sec">
        <h4>Controls</h4>
        {CONTROLS.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>
    </div>
  );
}
