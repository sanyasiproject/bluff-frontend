// Saanp Seedhi seat colours: the 4 Ludo colours, then purple, orange, pink and white for seats 5 to 8 (PARTY_COLORS_8)
import { LUDO_COLOR_HEX, PARTY_COLORS_8, type LudoColor } from '../../types';
import { colorName, GOTI_HEX } from '../turnkit/ColorMark';

/** seats 5 to 8: the party colours' hex */
const MORE: Record<string, string> = { purple: PARTY_COLORS_8[4], orange: PARTY_COLORS_8[5], pink: PARTY_COLORS_8[6], white: PARTY_COLORS_8[7] };

/** a seat's ring colour (Ludo's own for the first 4) */
export const snakesHex = (c: string): string => LUDO_COLOR_HEX[c as LudoColor] ?? MORE[c] ?? '#ffffff';

/** the colour chip's dot, as the goti draws it */
export const snakesGotiHex = (c: string): string => GOTI_HEX[c as LudoColor] ?? MORE[c] ?? '#ffffff';

/** Red, Blue, Green, Yellow, Purple, Orange, Pink, White */
export const snakesColorName = (c: string): string => colorName(MORE[c] ?? c);
