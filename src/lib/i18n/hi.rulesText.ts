import type { Dict, Pattern } from './types';

// Hindi that was missing in this app: "All rules as text" of Bomb Pass, Carrom, Sea Battle, Saanp Seedhi and Raja Mantri, and Carrom's shot controls
export const D: Dict = {
  // Bomb Pass
  'The holder gets a quick task: a sum, the bigger number, the ink colour, the odd one out, counting dots or an arrow. One tap answers it.':
    'बम जिसके पास हो उसे छोटा सवाल मिलता है: जोड़, बड़ी संख्या, स्याही का रंग, सबसे अलग वाला, बिंदु गिनना या तीर। एक टैप से जवाब दो।',
  'Right: the bomb flies to the next player round the table, who gets a new task at once. Wrong: the bomb shakes for a moment and a new task comes.':
    'सही जवाब: बम अगले खिलाड़ी के पास उड़ जाता है और उसे तुरंत नया सवाल मिलता है। ग़लत जवाब: बम थोड़ी देर हिलता है और नया सवाल आता है।',
  'When the fuse runs out the holder loses a heart: BOOM! After a short break a new round starts with the next player.':
    'फ़्यूज़ ख़त्म होने पर जिसके पास बम हो उसका एक दिल जाता है: धमाका! थोड़ा रुककर नया राउंड अगले खिलाड़ी से शुरू होता है।',
  'Near the end the bomb ticks faster and glows hotter. Nobody knows exactly when. 0 hearts and you are out; the last one standing wins.':
    'आख़िर के पास बम तेज़ टिक-टिक करता है और ज़्यादा दहकता है। ठीक समय किसी को नहीं पता। 0 दिल तो आप बाहर; आख़िर तक बचा खिलाड़ी जीतता है।',
  // Carrom
  '2 to 4 players, each shooting from their own side; the board always turns so your baseline is at the bottom.':
    '2 से 4 खिलाड़ी, हर कोई अपनी तरफ़ से खेलता है; बोर्ड हमेशा ऐसे घूमता है कि आपकी बेसलाइन नीचे रहे।',
  'Place the striker with the bar under the board or by dragging it on your baseline (it may not sit on a coin). Then press anywhere on the board and pull back like a slingshot: any direction, backward too. The dots show the way you aim and grow longer the harder you pull; where the coins go is up to you.':
    'बोर्ड के नीचे की पट्टी से या बेसलाइन पर खींचकर स्ट्राइकर रखो (गोटी के ऊपर नहीं)। फिर बोर्ड पर कहीं भी दबाकर गुलेल की तरह पीछे खींचो: किसी भी दिशा में, पीछे भी। बिंदु निशाने की दिशा दिखाते हैं और जितना ज़ोर से खींचो उतने लंबे होते हैं; गोटियाँ कहाँ जाएँ, यह आपके हाथ में है।',
  'Let go to set the aim, fine-tune it, then press Shoot (or turn on Lift to shoot). Pull back to the ring to cancel. Soft makes the whole pull a gentle shot.':
    'छोड़ो तो निशाना तय, उसे ठीक करो, फिर Shoot दबाओ (या Lift to shoot चालू करो)। रद्द करने के लिए वापस घेरे में लाओ। Soft से पूरा खिंचाव हल्का शॉट बनता है।',
  'Classic: each side owns a colour; white breaks first. 4 players play 2v2, partners sit opposite (3 players: Points only).':
    'क्लासिक: हर तरफ़ का एक रंग; सफ़ेद पहले शुरू करता है। 4 खिलाड़ी 2v2 खेलते हैं, साथी आमने-सामने बैठते हैं (3 खिलाड़ी: सिर्फ़ अंक वाला खेल)।',
  'Pocket your own coin or the queen and you shoot again. Pocketing only the other colour ends your turn and the coin stays theirs.':
    'अपनी गोटी या रानी डालो तो फिर खेलो। सिर्फ़ दूसरे रंग की गोटी डाली तो बारी ख़त्म और गोटी उन्हीं की रहती है।',
  "The queen needs a cover: pocket one of your coins on the same or the next shot, or she goes back to the centre. She can't be taken before your first coin.":
    'रानी को कवर चाहिए: उसी या अगले शॉट में अपनी एक गोटी डालो, वरना वह बीच में लौट जाती है। अपनी पहली गोटी से पहले रानी नहीं ले सकते।',
  'Fouls: the striker goes in, or it touches nothing. One of your pocketed coins goes back and the turn ends. Your last coin before the queen is covered is a foul too.':
    'फ़ाउल: स्ट्राइकर अंदर जाए या किसी को न छुए। आपकी डाली हुई एक गोटी वापस जाती है और बारी ख़त्म। रानी कवर होने से पहले अपनी आख़िरी गोटी डालना भी फ़ाउल है।',
  'A board ends when a side has pocketed all its coins. The winner scores 1 per coin of the other side left, plus 3 for a queen they covered.':
    'एक तरफ़ की सारी गोटियाँ अंदर जाएँ तो बोर्ड ख़त्म। जीतने वाले को दूसरी तरफ़ की हर बची गोटी का 1 अंक, और रानी कवर की हो तो 3 और।',
  'Points: every coin is yours to take. White 20, black 10, queen 50 (she still needs a cover, or she goes back). Most points wins.':
    'अंक: हर गोटी कोई भी ले सकता है। सफ़ेद 20, काली 10, रानी 50 (उसे कवर चाहिए, वरना वह वापस जाती है)। सबसे ज़्यादा अंक वाला जीतता है।',
  'Pocket anything and you shoot again. A foul (striker in, or touching nothing) is −10 and ends the turn.':
    'कुछ भी डालो तो फिर खेलो। फ़ाउल (स्ट्राइकर अंदर, या किसी को न छुआ) पर −10 और बारी ख़त्म।',
  'The board ends when all coins are gone. Highest score wins.': 'सारी गोटियाँ ख़त्म तो बोर्ड ख़त्म। सबसे ज़्यादा अंक वाला जीतता है।',
  'Full game: 3 boards.': 'पूरा खेल: 3 बोर्ड।',
  'Full game: first to 25 points, or the leader after 8 boards.': 'पूरा खेल: जो पहले 25 अंक बनाए, या 8 बोर्ड के बाद जो आगे हो।',
  'Quick game: one board.': 'क्विक खेल: एक बोर्ड।',
  'Quick: one board. Full: first to 25 (Classic) or 3 boards (Points).': 'क्विक: एक बोर्ड। पूरा: पहले 25 अंक (क्लासिक) या 3 बोर्ड (अंक)।',
  'About 20 seconds a shot; when time runs out a soft straight shot goes for you.':
    'हर शॉट के लिए लगभग 20 सेकंड; समय ख़त्म हो तो आपकी तरफ़ से एक हल्का सीधा शॉट लग जाता है।',
  // Sea Battle
  '2 to 8 players, each with their own 10 × 10 sea and a fleet of 5, 4, 3, 3 and 2.':
    '2 से 8 खिलाड़ी, हर एक का अपना 10 × 10 समुद्र और 5, 4, 3, 3 और 2 खानों के जहाज़।',
  'Placement (60 seconds): drag ships, tap one to turn it, or Shuffle. Ships may not overlap or touch, not even at the corners. Anything not placed in time is placed for you.':
    'जहाज़ रखना (60 सेकंड): जहाज़ खींचो, घुमाने के लिए टैप करो, या फेंटो। जहाज़ एक-दूसरे पर नहीं आ सकते, न छू सकते हैं, कोनों से भी नहीं। समय पर जो न रखा जाए, वह अपने आप रख दिया जाता है।',
  'On your turn pick any opponent still afloat and fire at one cell of their sea. A hit or a sink lets you fire again; a miss ends your turn. About 20 seconds a shot.':
    'अपनी बारी पर कोई भी तैरता विरोधी चुनो और उसके समुद्र के एक खाने पर फ़ायर करो। निशाना लगे या जहाज़ डूबे तो फिर फ़ायर; चूके तो बारी ख़त्म। हर शॉट के लिए लगभग 20 सेकंड।',
  "Everyone sees every shot on every sea, and sunk ships are shown. Nobody sees a ship that hasn't been hit.":
    'हर समुद्र का हर शॉट सबको दिखता है, और डूबे जहाज़ भी। जिस जहाज़ पर निशाना नहीं लगा, वह किसी को नहीं दिखता।',
  'When all your ships are sunk you are out. The last fleet afloat wins.': 'आपके सारे जहाज़ डूबे तो आप बाहर। आख़िरी तैरता बेड़ा जीतता है।',
  'Powers: sinking a ship earns a random power (hold up to 2). Use one in your turn: Salvo and Torpedo are your shot, after Radar you still fire.':
    'शक्तियाँ: जहाज़ डुबाने पर एक शक्ति मिलती है, कौन-सी यह किस्मत पर (2 तक रख सकते हो)। अपनी बारी में इस्तेमाल करो: सैल्वो और टॉरपीडो ही आपका शॉट हैं, रडार के बाद भी फ़ायर कर सकते हो।',
  'Radar: pick a 3 × 3 area of a sea and see how many ship cells hide there. Salvo: 3 shots at once on one sea. Torpedo: pick a row; it runs from the left until it hits a ship.':
    'रडार: किसी समुद्र का 3 × 3 हिस्सा चुनो और देखो वहाँ जहाज़ के कितने खाने छिपे हैं। सैल्वो: एक समुद्र पर एक साथ 3 शॉट। टॉरपीडो: एक पंक्ति चुनो; वह बाएँ से चलता है, जब तक किसी जहाज़ से न टकराए।',
  // Saanp Seedhi
  'Roll the dice on your turn; your goti walks that many squares by itself, from 1 up to 100.':
    'अपनी बारी पर पासा फेंको; गोटी ख़ुद उतने घर चलती है, 1 से 100 तक।',
  "Land on a ladder's foot 🪜 and climb to its top. Land on a snake's head 🐍 and slide down to its tail.":
    'सीढ़ी के नीचे 🪜 पहुँचे तो ऊपर चढ़ो। साँप के मुँह 🐍 पर पहुँचे तो पूँछ तक नीचे फिसलो।',
  'Need a 6: you roll a 6 to step onto square 1.': '6 चाहिए: घर 1 पर आने के लिए 6 चाहिए।',
  'Go straight: your goti starts moving from the first roll.': 'सीधे चलो: गोटी पहले पासे से ही चलने लगती है।',
  'Exact roll: land on 100 exactly; roll too much and you bounce back by the extra.':
    'ठीक अंक: ठीक 100 पर पहुँचना है; ज़्यादा आया तो उतने घर वापस।',
  'Any roll: reaching 100 or more finishes.': 'कोई भी अंक: 100 या उससे आगे पहुँचना काफ़ी है।',
  'Sixes roll again: a 6 gives another roll; three 6s in a row lose the turn.': '6 पर फिर से: 6 आए तो एक और बार फेंको; लगातार तीन छक्के आए तो बारी गई।',
  'First to 100 wins; the rest play on for the places.': 'जो पहले 100 पर पहुँचे वह जीतता है; बाकी अपनी जगह के लिए खेलते रहते हैं।',
  // Raja Mantri Chor Sipahi
  'Exactly 4 players (add bots to fill). Each round four folded chits are dealt: 👑 Raja, 🧐 Mantri, 🦹 Chor and 👮 Sipahi.':
    'ठीक 4 खिलाड़ी (कम हों तो बॉट जोड़ो)। हर राउंड चार मुड़ी पर्चियाँ बँटती हैं: 👑 राजा, 🧐 मंत्री, 🦹 चोर और 👮 सिपाही।',
  'Then the Mantri is shown and has 20 seconds to point at the Chor among the other two.':
    'फिर मंत्री दिखाया जाता है और उसके पास बाकी दो में से चोर पकड़ने के लिए 20 सेकंड होते हैं।',
  '5 or 10 rounds (host picks); the highest total wins, ties share the place.':
    '5 या 10 राउंड (होस्ट चुने); सबसे ज़्यादा कुल अंक वाला जीतता है, बराबर हों तो जगह साझा।',
  // Carrom: the shot controls at the table
  'The striker is on a coin: slide it off': 'स्ट्राइकर गोटी पर है: हटाओ',
  'Aim set': 'निशाना तय',
  'fine-tune or Shoot': 'ठीक करो या शॉट मारो',
  'Let go here to cancel': 'रद्द करने के लिए यहीं छोड़ो',
  'Drag anywhere on the board and pull back to aim': 'बोर्ड पर कहीं भी खींचकर पीछे ले जाओ और निशाना लो',
  'Let go to shoot': 'छोड़ो तो शॉट',
  'back to the ring cancels': 'घेरे में वापस लाओ तो रद्द',
  'Let go to set the aim': 'छोड़ो तो निशाना तय',
  'Fine-tune, then Shoot': 'ठीक करो, फिर शॉट',
  'Let go to place the striker': 'स्ट्राइकर रखने के लिए छोड़ो',
  'Striker controls': 'स्ट्राइकर कंट्रोल',
  'Striker left': 'स्ट्राइकर बाएँ',
  'Striker right': 'स्ट्राइकर दाएँ',
  'Striker position': 'स्ट्राइकर की जगह',
  'Power range': 'ज़ोर की रेंज',
  Soft: 'हल्का',
  'Soft: the whole pull is a gentle shot': 'हल्का: पूरा खिंचाव भी हल्का शॉट',
  'Full: from a tap to a smash': 'पूरा: हल्के टच से ज़ोरदार शॉट तक',
  'Gentle tap': 'हल्का टच',
  Strong: 'तेज़',
  Smash: 'ज़ोरदार',
  'Turn aim left': 'निशाना बाएँ घुमाओ',
  'Turn aim right': 'निशाना दाएँ घुमाओ',
  'Less power': 'कम ज़ोर',
  'More power': 'ज़्यादा ज़ोर',
  'Cancel the aim': 'निशाना रद्द करो',
  Shoot: 'शॉट',
  'Lift to shoot': 'छोड़ते ही शॉट',
  'On: lifting your finger shoots at once. Off: you get a Shoot button': 'चालू: उंगली उठाते ही शॉट। बंद: शॉट बटन मिलेगा',
  pocketed: 'गोटियाँ',
};

export const P: Pattern[] = [
  [/^2 to 8 players, everyone at once\. Everyone starts with (2 or 3|\d) hearts\.$/, (m) => `2 से 8 खिलाड़ी, सब एक साथ। सबके पास शुरू में ${m[1].replace(' or ', ' या ')} दिल।`],
  [/^A lit bomb starts with a random player\. Its fuse is secret \((.+) seconds\)\.$/, (m) => `जलता बम किसी एक खिलाड़ी से शुरू होता है, किससे यह किस्मत पर। उसका फ़्यूज़ गुप्त है (${m[1].replace(', or 8 to 20 on Fast,', ', या तेज़ में 8 से 20').replace(' to ', ' से ')} सेकंड)।`],
  [/^Bite: land on another player's square and they go back (\d+) squares\.$/, 'काटना: किसी और खिलाड़ी के घर पर पहुँचो तो वह $1 घर पीछे जाता है।'],
  [/^Tap your chit to open it \(it opens by itself after (\d+) s\)\. Only you see yours; the Raja shows himself to everyone\.$/, 'पर्ची खोलने के लिए टैप करो ($1 सेकंड बाद ख़ुद खुल जाती है)। आपकी पर्ची सिर्फ़ आपको दिखती है; राजा ख़ुद को सबको दिखाता है।'],
  [/^Points each round: Raja (\d+), Mantri (\d+), Sipahi (\d+), Chor (\d+)\. A wrong guess \(or no guess\) swaps the Mantri's and the Chor's points\.$/, 'हर राउंड के अंक: राजा $1, मंत्री $2, सिपाही $3, चोर $4। ग़लत अंदाज़े पर (या अंदाज़ा न लगाने पर) मंत्री और चोर के अंक आपस में बदल जाते हैं।'],
  [/^(\d+) rounds; the highest total wins, ties share the place\.$/, '$1 राउंड; सबसे ज़्यादा कुल अंक वाला जीतता है, बराबर हों तो जगह साझा।'],
];
