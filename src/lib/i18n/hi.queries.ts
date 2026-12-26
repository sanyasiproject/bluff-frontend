import type { Dict, Pattern } from './types';

// since 2026-12-26: five messages a day to the admins, the password request card (Profile → Settings), the Support chat's
// reply box, and Admin → 📨 Queries (the one inbox every admin shares)
export const D: Dict = {
  'This is your own message. Another admin can answer it': 'यह आपका अपना मैसेज है। कोई दूसरा एडमिन इसका जवाब दे सकता है',
  // Profile → Settings: the password request card
  '🔑 Request password change': '🔑 पासवर्ड बदलने की रिक्वेस्ट',
  'Forgot it or want a new one? Ask the admins. They send you a reset code.': 'पासवर्ड भूल गए या नया चाहिए? एडमिन से कहो। वे आपको रीसेट कोड भेजेंगे।',
  'The admins get your request. They answer in 💬 Messages with a reset code.': 'आपकी रिक्वेस्ट एडमिन को जाएगी। वे 💬 मैसेज में रीसेट कोड के साथ जवाब देंगे।',
  // Contact admin
  'Your message goes to the admins.': 'आपका मैसेज एडमिन को जाएगा।',
  'They will answer in 💬 Messages.': 'जवाब 💬 मैसेज में आएगा।',
  // Admin → Queries: the tab and the list
  '📨 Queries': '📨 सवाल',
  'No one is waiting': 'कोई इंतज़ार में नहीं है',
  '1 player is waiting': '1 खिलाड़ी जवाब के इंतज़ार में है',
  'No messages from players yet': 'खिलाड़ियों का अभी कोई मैसेज नहीं',
  '🚩 Report': '🚩 शिकायत',
  '💬 Message': '💬 मैसेज',
  'Load more': 'और देखें',
  // a player's thread
  'Open player': 'खिलाड़ी का पेज खोलो',
  '🔑 Reset code on': '🔑 रीसेट कोड चालू',
  Blocked: 'ब्लॉक',
  '(admin)': '(एडमिन)',
  'Reply as Support': 'सहायता की तरफ़ से जवाब लिखो',
  Reply: 'जवाब दो',
  'No messages yet': 'अभी कोई मैसेज नहीं',
  Player: 'खिलाड़ी',
};

export const P: Pattern[] = [
  // the day's limit (CONTACT_LIMIT_TEXT) and what is left
  [/^You can write to the admins (\d+) times a day\. Try again tomorrow$/, 'आप एडमिन को दिन में $1 बार लिख सकते हो। कल फिर कोशिश करो'],
  [/^(\d+) of (\d+) messages left today$/, 'आज $2 में से $1 मैसेज बचे हैं'],
  [/^The admins get your request and answer in 💬 Messages\. It counts as 1 of your (\d+) messages today\.$/, 'आपकी रिक्वेस्ट एडमिन को जाएगी और जवाब 💬 मैसेज में आएगा। यह आज के $1 मैसेज में से 1 गिना जाएगा।'],
  // Admin → Queries
  [/^(\d+) players are waiting$/, '$1 खिलाड़ी जवाब के इंतज़ार में हैं'],
  [/^Reply to (.+)$/, '$1 को जवाब दो'],
];
