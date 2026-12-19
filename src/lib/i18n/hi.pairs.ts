import type { Dict, Pattern } from './types';

// shared seats (Pair up): the host's setting, the lobby's sides, the "You & Asha" tag and the server's lines about sides
export const D: Dict = {
  'Pair up': 'जोड़ी बनाओ',
  '2 per side': 'हर पक्ष में 2',
  'Two people share a side; either one can play its move': 'एक पक्ष में दो लोग; उसकी चाल दोनों में से कोई भी चल सकता है',
  'Not in real-time games': 'सब एक साथ खेलने वाले खेलों में नहीं',
  'Not in cup matches': 'कप मैचों में नहीं',
  'Not on ranked tables': 'रैंक्ड टेबल पर नहीं',
  'Turn off 2 vs 2 first': 'पहले 2 बनाम 2 बंद करें',
  Sides: 'पक्ष',
  'Your side': 'आपका पक्ष',
  'Move here': 'यहाँ आएँ',
  'Tap Move here to switch sides': 'पक्ष बदलने के लिए "यहाँ आएँ" दबाएँ',
  'Shuffle pairs': 'जोड़ियाँ मिलाएँ',
  'Need at least 2 sides': 'कम से कम 2 पक्ष चाहिए',
  'Too many players for 2 per side': 'हर पक्ष में 2 के हिसाब से खिलाड़ी ज़्यादा हैं',
  'Update the app to play shared seats': 'साझा सीट पर खेलने के लिए ऐप अपडेट करें',
  // the server's refusals
  'Invalid side': 'ग़लत पक्ष',
  'Pairs need at least 3 players': 'जोड़ियों के लिए कम से कम 3 खिलाड़ी चाहिए',
  'Sides can only change in the lobby': 'पक्ष सिर्फ़ लॉबी में बदल सकते हैं',
  'That side is full': 'वह पक्ष भरा है',
  'Turn on Pair up first': 'पहले "जोड़ी बनाओ" चालू करें',
  'Your side would be left empty': 'आपका पक्ष खाली रह जाएगा',
  // asking someone on another side to swap sides
  'Tap 🔄 and a name to ask them to swap sides with you': 'जिससे पक्ष बदलना हो, 🔄 और उसका नाम दबाएँ',
  "You're already on the same side": 'आप पहले से एक ही पक्ष में हैं',
  'You’re already on the same side': 'आप पहले से एक ही पक्ष में हैं',
};

export const P: Pattern[] = [
  [/^Side (\d+)$/, 'पक्ष $1'],
  [/^You & (.+)$/, 'आप और $1'],
  [/^(.+) needs (\d+) sides: add bots to fill them$/, '$1 के लिए $2 पक्ष चाहिए: बॉट जोड़कर भरें'],
  [/^(.+) must update the app \(reload it\) to play shared seats$/, '$1 को साझा सीट पर खेलने के लिए ऐप अपडेट (रीलोड) करना होगा'],
  [/^(.+) shuffled the pairs$/, '$1 ने जोड़ियाँ मिलाईं'],
  [/^⏰ (.+) played for (.+)$/, '⏰ $1 ने $2 की ओर से चाल चली'],
  // "Asha left the game. Ravi plays on": each part on its own
  [/^([^.]+) plays on$/, '$1 खेल जारी रखेंगे'],
  [/^(.+) is for (\d+) to (\d+) players$/, '$1 $2 से $3 खिलाड़ियों के लिए है'],
  [/^Move (\d+) to watching first$/, 'पहले $1 को देखने वालों में भेजें'],
  // swapping sides: the buttons, my ask, the ask to me and the server's lines
  [/^Swap sides with (.+)$/, '$1 के साथ पक्ष बदलें'],
  [/^Asked (.+) to swap sides(…?)$/, '$1 से पक्ष बदलने को कहा$2'],
  [/^Asked ([^·…]+)…$/, '$1 से पूछा…'],
  [/^(.+) wants to swap sides with you$/, '$1 आपसे पक्ष बदलना चाहते हैं'],
  [/^You['’]d join Side (\d+) with ([^.]+)$/, 'आप $2 के साथ पक्ष $1 में जाएँगे'],
  [/^You['’]d move to Side (\d+)$/, 'आप पक्ष $1 में जाएँगे'],
  [/^(.+) and (.+) swapped sides$/, '$1 और $2 ने पक्ष बदले'],
  [/^(.+) asked (.+) to swap sides$/, '$1 ने $2 से पक्ष बदलने को कहा'],
  [/^(.+) said no to swapping$/, '$1 ने पक्ष बदलने से मना किया'],
];
