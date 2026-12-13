import type { Dict, Pattern } from './types';

// Darts: darts a turn (lobby option, rules), whole rounds and the bull-off (table, seats, banners, rules, tips)
export const D: Dict = {
  // lobby option
  'Darts a turn': 'हर बारी डार्ट',
  'One dart, then the next player': 'एक डार्ट, फिर अगला खिलाड़ी',
  'Classic: three darts a turn': 'क्लासिक: हर बारी तीन डार्ट',
  // rules
  'One dart a turn.': 'हर बारी एक डार्ट।',
  '2 darts a turn.': 'हर बारी 2 डार्ट।',
  '3 darts a turn.': 'हर बारी 3 डार्ट।',
  '1, 2 or 3 darts a turn (the host picks).': 'हर बारी 1, 2 या 3 डार्ट (होस्ट चुनें)।',
  'A line sweeps up and down: tap to stop it. Then a line sweeps left and right: tap again and the dart flies to where they cross.':
    'एक रेखा ऊपर-नीचे चलती है: टैप करके रोकें। फिर एक रेखा बाएँ-दाएँ चलती है: फिर टैप करें और डार्ट वहीं जाता है जहाँ दोनों मिलती हैं।',
  'Land exactly on 0 to finish. The round is always played to the end, so everyone gets the same number of turns.':
    'ठीक 0 पर पहुँचकर पूरा करें। हर राउंड आख़िर तक खेला जाता है, ताकि सबको बराबर बारियाँ मिलें।',
  'Two or more hit 0 in the same round? A bull-off: one dart each at the centre, closest wins; an exact tie throws again.':
    'एक ही राउंड में दो या ज़्यादा 0 पर पहुँचे? बुल-ऑफ़: सब बीच में एक-एक डार्ट फेंकते हैं, जो सबसे पास वो जीते; बिल्कुल बराबर हो तो फिर से फेंकें।',
  'Play goes on for the places until one player is left.': 'एक खिलाड़ी बचने तक बाक़ी स्थानों के लिए खेल चलता है।',
  // tips
  'Every round is played to the end, so everyone gets the same number of turns': 'हर राउंड आख़िर तक खेला जाता है, ताकि सबको बराबर बारियाँ मिलें',
  'Hit zero in the same round as someone else? A bull-off: closest to the centre wins': 'किसी और के साथ एक ही राउंड में 0? बुल-ऑफ़: बीच के सबसे पास वाला जीते',
  // table
  'Tap to stop each line · one dart': 'हर रेखा को टैप करके रोकें · एक डार्ट',
  '🎯 One dart a turn': '🎯 हर बारी एक डार्ट',
  '🎯 Bull-off': '🎯 बुल-ऑफ़',
  '🎯 Bull-off!': '🎯 बुल-ऑफ़!',
  '🎯 Bull-off: aim for the centre': '🎯 बुल-ऑफ़: बीच का निशाना लगाओ',
  '🎯 Bull-off: closest to the centre wins': '🎯 बुल-ऑफ़: बीच के सबसे पास वाला जीते',
  '🎯 Exact tie: throw again!': '🎯 बिल्कुल बराबर: फिर से फेंको!',
  'Closest to the centre wins': 'बीच के सबसे पास वाला जीते',
  'Throw again!': 'फिर से फेंको!',
  'Exact tie': 'बिल्कुल बराबर',
  'the others finish the round': 'बाक़ी राउंड पूरा करेंगे',
  'bull-off next': 'अब बुल-ऑफ़',
  '🎯 Hit zero, waiting for the round': '🎯 0 पर पहुँचे, राउंड पूरा होने का इंतज़ार',
  'hit zero': '0 पर पहुँचे',
  'Bull-off': 'बुल-ऑफ़',
};

export const P: Pattern[] = [
  [/^🎯 Bull-off: (.+) is throwing$/, '🎯 बुल-ऑफ़: $1 फेंक रहे हैं'],
  [/^🎯 Bull-off · (\d+) mm$/, '🎯 बुल-ऑफ़ · $1 मि.मी.'],
  [/^👑 Closest: (.+)$/, '👑 सबसे पास: $1'],
  [/^(.+) hit zero$/, '$1 0 पर पहुँचे'],
  [/^🎯 (\d) darts a turn$/, '🎯 हर बारी $1 डार्ट'],
  [/^Round (\d+)$/, 'राउंड $1'],
];
