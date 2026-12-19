// Domineering rules: little boards (down, across, the ghost, no room, 2 vs 2), then the short lines, 2 vs 2, the lobby options and the controls
import '../../styles/land-coinrow-ui.css';
import '../../styles/land-domineering.css';
import '../../styles/land-domineering-ui.css';
import type { ReactNode } from 'react';
import { PARTY_COLORS } from '../../types';
import { DomBoard, type DomDir } from './DomBoard';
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
const OPTIONS = ['Board: 6 × 6, 7 × 7 or 8 × 8 squares.', "Host lays: Random, Down (Down moves first) or Across. With Random, the last game's loser lays down on Play again.", 'Teams: 2 vs 2 with 4 players.'];
const CONTROLS = ['Tap a square to see a ghost domino your way, then tap it again or press Place.', 'Dark squares are ones your domino can no longer cover.', 'Moves left counts the spots each player could still use.'];

const C = [PARTY_COLORS[0], PARTY_COLORS[1]];
const DIRS: DomDir[] = ['down', 'across'];
// 2 vs 2: team colours (blue, orange; darker for the second partner), partners (seats 1 & 3, 2 & 4) share a way
const C4 = [...TEAM_SEAT_COLORS];
const DIRS4: DomDir[] = ['down', 'across', 'down', 'across'];
const E = -1;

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
        <Pic title="Tap: a ghost" sub="tap again to lay it">
          <Mini cells={[E, 0, E, E, E, 0, E, E, 1, 1, E, E, E, E, E, E]} ghost={10} />
        </Pic>
        <Pic title="No room? You lose" sub="Across can't fit one">
          <Mini cells={[0, 0, 1, 1, 0, 0, 1, 1, 0, 0, E, 0, 0, 0, E, 0]} stuck={1} />
        </Pic>
        <Pic title="2 vs 2" sub="🔵 down, 🟠 across">
          <DomBoard mini size={4} cells={[E, 0, E, 2, E, 0, E, 2, 1, 1, E, E, E, E, 3, 3]} colors={C4} dirs={DIRS4} last={null} live={false} myDir="down" mySeat={0} />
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
