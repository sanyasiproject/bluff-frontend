// Dots and Boxes box looks (each player's pick, seen by everyone): the boxes a player closes carry that player's pattern over their colour (lines stay plain)
import { gameLookOf } from '../../lib/gameLooks';
import type { PublicPlayer } from '../../types';

/** each player's box look by id (Solid by default) */
export const boxLooks = (players: readonly PublicPlayer[], ids: readonly string[]): Record<string, string> => Object.fromEntries(ids.map((id) => [id, gameLookOf(players, 'dots', id).boxes]));

/** the class a box look adds to closed boxes (none for Solid, so it stays as it always was) */
export const boxLookClass = (look: string | undefined): string | false => !!look && look !== 'solid' && `bl-${look}`;
