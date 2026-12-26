import type { Dict, Pattern } from './types';

// asking the admins for a password change (Settings, Forgot password) and the support chats it opens (Friends, the chat page)
// and Contact admin (one message a day), the one Support chat and the game's notices in it
export const D: Dict = {
  // Profile → Settings
  '🔑 Password': '🔑 पासवर्ड',
  'Forgot or want to change your password? Ask the admins.': 'पासवर्ड भूल गए या बदलना है? एडमिन से कहो।',
  'Request password change': 'पासवर्ड बदलने की रिक्वेस्ट',
  'Sent ✓ An admin will message you in 💬 Messages.': 'भेज दिया ✓ कोई एडमिन आपको 💬 मैसेज में लिखेगा।',
  'Ask the admins for a password change?': 'एडमिन से पासवर्ड बदलने को कहें?',
  'Every admin gets a message from you. One of them will message you back with a 6-digit code.': 'हर एडमिन को आपका मैसेज जाएगा। उनमें से कोई आपको 6 अंकों का कोड भेजेगा।',
  'Send request': 'रिक्वेस्ट भेजो',
  'Sending…': 'भेज रहे हैं…',
  'You asked a little while ago. Please wait before asking again.': 'आपने अभी कुछ देर पहले पूछा था। फिर से पूछने से पहले थोड़ा रुको।',
  // Forgot password
  'No code yet? Ask the admins': 'अभी कोड नहीं है? एडमिन से कहो',
  'Your username': 'आपका यूज़रनेम',
  'If that account exists, the admins have been told. Ask them for the 6-digit code.': 'अगर यह अकाउंट है, तो एडमिन को बता दिया गया है। उनसे 6 अंकों का कोड माँगो।',
  // support chats
  '🛟 Support': '🛟 सहायता',
  '🛟 Admin': '🛟 एडमिन',
  '🛠 Account': '🛠 अकाउंट',
  'This chat closed. Request again from Settings if you still need help': 'यह चैट बंद हो गई। अब भी मदद चाहिए तो सेटिंग्स से फिर रिक्वेस्ट भेजो',
  // Contact admin: one message a day (Profile → Settings, and the button under the Support chat)
  '✉️ Contact admin': '✉️ एडमिन को लिखो',
  'Your message goes to the admins. You can write once a day.': 'आपका मैसेज एडमिन को जाएगा। दिन में एक बार लिख सकते हो।',
  '🔑 Password help': '🔑 पासवर्ड में मदद',
  '🚩 Report a player': '🚩 खिलाड़ी की शिकायत',
  '💬 Something else': '💬 कुछ और',
  'What is it about?': 'किस बारे में है?',
  'Add a note (you can leave this empty)': 'कुछ लिखना हो तो लिखो (खाली भी छोड़ सकते हो)',
  "The player's name and what happened": 'खिलाड़ी का नाम और क्या हुआ',
  'Write your message': 'अपना मैसेज लिखो',
  'Your message': 'आपका मैसेज',
  'Sent ✓ The admins will answer in 💬 Messages': 'भेज दिया ✓ एडमिन 💬 मैसेज में जवाब देंगे',
  'Send this message to the admins?': 'यह मैसेज एडमिन को भेजें?',
  'You can write once a day. They will answer in 💬 Messages.': 'दिन में एक बार लिख सकते हो। जवाब 💬 मैसेज में आएगा।',
  'Pick what your message is about': 'चुनो कि मैसेज किस बारे में है',
  'Too many requests, try again in a minute': 'बहुत ज़्यादा रिक्वेस्ट, एक मिनट बाद फिर कोशिश करो',
  // the one Support chat (a player never sees an admin's name) and the game's own notices in it
  Support: 'सहायता',
  "Notices from the game. You can't reply here": 'गेम की तरफ़ से सूचनाएँ। यहाँ जवाब नहीं दे सकते',
  "⚠️ Someone tried to log in to your account many times today. If it wasn't you, ask the admins for a reset code: Profile → Settings → Request password change.":
    '⚠️ आज किसी ने आपके अकाउंट में कई बार लॉग इन करने की कोशिश की। अगर वो आप नहीं थे, तो एडमिन से रीसेट कोड माँगें: प्रोफ़ाइल → सेटिंग्स → पासवर्ड बदलने की रिक्वेस्ट।',
  "⚠️ Someone tried to log in to your account many times today. If it wasn't you, ask the admins for a password reset code: Profile → Settings → Contact admin → Password help.":
    '⚠️ आज किसी ने आपके अकाउंट में कई बार लॉग इन करने की कोशिश की। अगर वो आप नहीं थे, तो एडमिन से पासवर्ड रीसेट कोड माँगें: प्रोफ़ाइल → सेटिंग्स → एडमिन को लिखो → पासवर्ड में मदद।',
  "⚠️ Someone tried to log in to your account many times today. If it wasn't you, change your password to a strong one: Profile → Settings → Change password.":
    '⚠️ आज किसी ने आपके अकाउंट में कई बार लॉग इन करने की कोशिश की। अगर वो आप नहीं थे, तो अपना पासवर्ड बदलकर मज़बूत पासवर्ड रखो: प्रोफ़ाइल → सेटिंग्स → पासवर्ड बदलो।',
};

export const P: Pattern[] = [
  [/^Asked at (.+)$/, 'पूछा: $1'],
  [/^you can ask again tomorrow at (.+)$/, 'कल $1 पर फिर पूछ सकते हो'],
  [/^you can ask again at (.+)$/, '$1 पर फिर पूछ सकते हो'],
  // Contact admin: when the next message may go, and the server's lines
  [/^You can write again tomorrow at (.+)$/, 'कल $1 पर फिर लिख सकते हो'],
  [/^You can write again at (.+)$/, '$1 पर फिर लिख सकते हो'],
  [/^You asked already\. Try again after (.+)$/, 'आप पहले ही लिख चुके हो। $1 के बाद फिर कोशिश करो'],
  [/^Write at least (\d+) characters$/, 'कम से कम $1 अक्षर लिखो'],
];
