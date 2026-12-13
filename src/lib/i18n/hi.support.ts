import type { Dict, Pattern } from './types';

// asking the admins for a password change (Settings, Forgot password) and the support chats it opens (Friends, the chat page)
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
};

export const P: Pattern[] = [
  [/^Asked at (.+)$/, 'पूछा: $1'],
  [/^you can ask again tomorrow at (.+)$/, 'कल $1 पर फिर पूछ सकते हो'],
  [/^you can ask again at (.+)$/, '$1 पर फिर पूछ सकते हो'],
];
