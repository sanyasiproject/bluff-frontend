import type { Dict, Pattern } from './types';

// Sikka Line: catalog, lobby options, table, rules, announcer, profile
export const D: Dict = {
  'Sikka Line': 'सिक्का लाइन',
  'Drop coins, line them up before anyone else': 'सिक्के गिराओ, सबसे पहले लाइन बनाओ',
  'Drop coins in turns; line them up to win': 'बारी-बारी सिक्के गिराओ; लाइन बनाओ और जीतो',
  // lobby options
  Line: 'लाइन',
  'Bigger board, longer game': 'बड़ा बोर्ड, लंबा खेल',
  Bigger: 'बड़ा',
  'Sized for the players and the line': 'खिलाड़ियों और लाइन के हिसाब से',
  'One size up': 'एक साइज़ बड़ा',
  // table
  'Setting up the coin stand…': 'सिक्कों का स्टैंड लग रहा है…',
  'Your turn: drop a coin': 'आपकी बारी: सिक्का गिराओ',
  'Nice block!': 'बढ़िया रोका!',
  "The board is full. It's a draw": 'बोर्ड भर गया। बराबरी',
  'The board is full': 'बोर्ड भर गया',
  'You win with the longest line': 'सबसे लंबी लाइन से आप जीते',
  'That column is full': 'यह कॉलम भर गया है',
  'Pick a column on the board': 'बोर्ड पर कोई कॉलम चुनो',
  'The game is over': 'गेम ख़त्म हो गया',
  "You're not playing this game": 'आप यह गेम नहीं खेल रहे',
  'The middle columns make the most lines': 'बीच के कॉलम से सबसे ज़्यादा लाइनें बनती हैं',
  "Don't drop right under a rival's winning spot": 'विरोधी की जीत वाली जगह के ठीक नीचे सिक्का मत गिराओ',
  'Your team loses the game': 'आपकी टीम गेम हार जाएगी',
  'Your coins stay on the board': 'आपके सिक्के बोर्ड पर रहेंगे',
  'Their coins stay on the board': 'उनके सिक्के बोर्ड पर रहेंगे',
  // rules
  'Take turns dropping a coin into a column. It falls to the lowest free spot.': 'बारी-बारी किसी कॉलम में सिक्का गिराओ। वह सबसे नीचे की खाली जगह पर गिरता है।',
  'Line up 4 (or 5) of your colour across, down or diagonally to win.': 'अपने रंग के 4 (या 5) सिक्के आड़ी, खड़ी या तिरछी लाइन में लगाओ और जीतो।',
  'Line up 5 of your colour across, down or diagonally to win.': 'अपने रंग के 5 सिक्के आड़ी, खड़ी या तिरछी लाइन में लगाओ और जीतो।',
  "Block your rivals' lines.": 'विरोधियों की लाइनें रोको।',
  'In Jodi, partners share a colour and take turns A, B, A, B.': 'जोड़ी में साथियों का एक ही रंग होता है और बारी A, B, A, B चलती है।',
  'A full board is a draw with 2 players; with 3 or 4 the longest line wins.': '2 खिलाड़ियों में भरा बोर्ड बराबरी है; 3 या 4 में सबसे लंबी लाइन वाला जीतता है।',
  'On Play again the last player starts.': 'फिर से खेलने पर आख़िरी नंबर वाला शुरू करता है।',
  'How to play Sikka Line': 'सिक्का लाइन कैसे खेलें',
  // announcer
  'The board is full. It’s a draw 🤝': 'बोर्ड भर गया। बराबरी 🤝',
};

export const P: Pattern[] = [
  [/^You line up (\d+)!$/, 'आपकी $1 की लाइन बन गई!'],
  // before the plain "line up": "Ravi can line up 4!" is a warning, not a win
  [/^(.+) can line up (\d+)!$/, '$1 अगली चाल में $2 की लाइन बना सकते हैं!'],
  [/^(.+) line up (\d+)!$/, '$1 की $2 की लाइन बन गई!'],
  [/^(.+) blocked a line$/, '$1 ने एक लाइन रोक दी'],
  [/^(.+)'s turn \(your team\)$/, '$1 की बारी (आपकी टीम)'],
  [/^(.+) wins with the longest line$/, 'सबसे लंबी लाइन से $1 जीते'],
  [/^🎯 Line up (\d+) to win$/, '🎯 जीतने के लिए $1 की लाइन बनाओ'],
  [/^🪙 (\d+) coins on a (\d+) × (\d+) board$/, '🪙 $2 × $3 बोर्ड पर $1 सिक्के'],
  [/^🤝 Your team: (.+)$/, '🤝 आपकी टीम: $1'],
  [/^Line up (\d+) across, down or diagonally to win$/, 'आड़ी, खड़ी या तिरछी $1 की लाइन बनाओ और जीतो'],
  [/^🪙 (\d+) lines · 🛡️ (\d+) blocks$/, '🪙 $1 लाइनें · 🛡️ $2 बार रोका'],
  // the server's game over lines
  [/^(.+) and (.+) line up (\d+) and win 🎉$/, '$1 और $2 ने $3 की लाइन बनाई और जीते 🎉'],
  [/^(.+) lines up (\d+) and wins 🎉$/, '$1 ने $2 की लाइन बनाई और जीते 🎉'],
  [/^The board is full\. (.+) wins with the longest line 🎉$/, 'बोर्ड भर गया। सबसे लंबी लाइन से $1 जीते 🎉'],
  [/^Game over\. (.+) wins 🎉$/, 'गेम ख़त्म। $1 जीते 🎉'],
  [/^Game over\. (.+) and (.+) win 🎉$/, 'गेम ख़त्म। $1 और $2 जीते 🎉'],
];
