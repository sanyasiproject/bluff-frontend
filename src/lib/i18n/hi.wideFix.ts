import type { Dict, Pattern } from './types';

// small fixes: log in / out while in a room, stake funnelling alerts, Crazy 7 / Rang short picks, the lobby's game list and Suggest for non-hosts
export const D: Dict = {
  'Leave the room first': 'पहले रूम छोड़ें',
  'Leave the room first to log out': 'लॉग आउट के लिए पहले रूम छोड़ें',
  'Stake funnelling': 'दाँव से सिक्के जमा करना',
  // lobby: the game list for non-hosts, Suggest to the room
  Suggest: 'सुझाओ',
  'Sent to the room': 'रूम में भेज दिया',
  'Wait a moment before the next one': 'अगले से पहले थोड़ा रुको',
  'Only the host changes the game: tap one to suggest it': 'गेम सिर्फ़ होस्ट बदलता है: सुझाने के लिए किसी पर टैप करो',
  'Only the host changes the game': 'गेम सिर्फ़ होस्ट बदलता है',
  'via staked games': 'दाँव वाले गेम से',
  // chess rules while they load (lobby Help and the in-game 📘 How to play)
  'Loading the rules…': 'नियम लोड हो रहे हैं…',
};

export const P: Pattern[] = [
  [/^Won 🪙 ([\d,]+) from (\d+) new accounts$/, '$2 नए अकाउंट से 🪙 $1 जीते'],
  [
    /^Stake funnelling: (\d+)\+ accounts up to (\d+) days old, (\d+%)\+ of their staked losses to one account$/,
    'दाँव से सिक्के जमा करना: $2 दिन तक पुराने $1+ अकाउंट, उनकी दाँव की हार का $3+ एक ही अकाउंट को',
  ],
  // Crazy 7 / Rang: the deck runs short of a pick
  [/^Only (\d+) cards? left to pick$/, (m) => (m[1] === '1' ? 'उठाने को सिर्फ़ 1 पत्ता बचा' : `उठाने को सिर्फ़ ${m[1]} पत्ते बचे`)],
];
