// Textes de l interface en francais et en anglais.
import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

const fr = {
  appName: 'MorsIA',
  tabKeyer: 'Émetteur',
  tabTranslate: 'Traduire',
  tabLab: 'Labo IA',

  keyerHint: 'Touchez une lettre du panneau ou maintenez le bouton',
  keyHold: 'Cliquer ou maintenir pour émettre',
  soundOn: 'Couper le son',
  soundOff: 'Activer le son',
  backspace: 'Effacer',
  clear: 'Tout effacer',
  play: 'Jouer',
  stop: 'Stop',
  message: 'Message',
  tableHint: 'Voyant rouge : tableau',
  darkMode: 'Thème sombre',
  lightMode: 'Thème clair',

  textToMorse: 'Texte → Morse',
  morseToText: 'Morse → Texte',
  inputText: 'Texte',
  inputMorse: 'Morse',
  placeholderText: 'Écrivez votre message…',
  placeholderMorse: 'Collez ou tapez du morse : ... --- ...',
  output: 'Résultat',
  outputEmpty: 'La traduction apparaîtra ici',
  copyText: 'Copier le texte',
  copyMorse: 'Copier le morse',
  copied: 'Copié',
  swap: 'Inverser',
  chars: 'caractères',

  tableTitle: 'Alphabet morse',
  tableSubtitle: 'Touchez un caractère pour l’entendre',
  letters: 'Lettres',
  digits: 'Chiffres',
  punctuation: 'Ponctuation',
  close: 'Fermer',

  labTitle: 'Labo IA',
  labSubtitle: 'Décodez et traduisez le morse grâce à l’intelligence artificielle.',
  scanTitle: 'Scanner une image',
  scanDesc: 'Pointez la caméra sur un message en morse écrit ou imprimé pour le décoder.',
  scanAction: 'Ouvrir la caméra',
  openGallery: 'Ouvrir la galerie',
  listenTitle: 'Écouter un son',
  listenDesc: 'Faites écouter un signal morse sonore, l’app écrit ce qu’elle entend.',
  listenAction: 'Démarrer l’écoute',
  speakTitle: 'Parler',
  speakDesc: 'Dites une phrase à voix haute, elle est traduite directement en morse.',
  speakAction: 'Appuyer pour parler',
  scanBusy: 'Analyse…',
  scanNothing: 'Aucun morse trouvé. Cadrez les points et les traits de près, sur un fond uni.',
  listenStop: 'Arrêter l’écoute',
  listenHint: 'J’écoute… Approchez le micro de la source du son.',
  speakStop: 'Arrêter',
  speakHint: 'Parlez, la traduction s’affiche en direct.',
  errPermission: 'Accès refusé. Autorisez-le dans les réglages du téléphone ou du navigateur.',
  errNeedsBuild: 'Cette fonction demande l’application installée (APK), elle ne marche pas dans Expo Go.',
  errBrowser: 'Ce navigateur ne la prend pas en charge. Essayez Chrome ou Edge.',
  errFailed: 'Une erreur est survenue, réessayez.',

  updateAvailable: 'Nouvelle version disponible',
  updateInstall: 'Installer',
  dismiss: 'Plus tard',
};

export type Strings = typeof fr;

const en: Strings = {
  appName: 'MorsIA',
  tabKeyer: 'Transmitter',
  tabTranslate: 'Translate',
  tabLab: 'AI Lab',

  keyerHint: 'Tap a letter on the board or hold the key',
  keyHold: 'Tap or hold to transmit',
  soundOn: 'Mute sound',
  soundOff: 'Turn sound on',
  backspace: 'Delete',
  clear: 'Clear all',
  play: 'Play',
  stop: 'Stop',
  message: 'Message',
  tableHint: 'Red light: chart',
  darkMode: 'Dark theme',
  lightMode: 'Light theme',

  textToMorse: 'Text → Morse',
  morseToText: 'Morse → Text',
  inputText: 'Text',
  inputMorse: 'Morse',
  placeholderText: 'Type your message…',
  placeholderMorse: 'Paste or type Morse: ... --- ...',
  output: 'Result',
  outputEmpty: 'The translation will appear here',
  copyText: 'Copy text',
  copyMorse: 'Copy Morse',
  copied: 'Copied',
  swap: 'Swap',
  chars: 'characters',

  tableTitle: 'Morse alphabet',
  tableSubtitle: 'Tap a character to hear it',
  letters: 'Letters',
  digits: 'Digits',
  punctuation: 'Punctuation',
  close: 'Close',

  labTitle: 'AI Lab',
  labSubtitle: 'Decode and translate Morse with artificial intelligence.',
  scanTitle: 'Scan an image',
  scanDesc: 'Point the camera at written or printed Morse to decode it.',
  scanAction: 'Open camera',
  openGallery: 'Open gallery',
  listenTitle: 'Listen to audio',
  listenDesc: 'Let the app hear a Morse sound signal and it writes what it hears.',
  listenAction: 'Start listening',
  speakTitle: 'Speak',
  speakDesc: 'Say a sentence out loud and it is translated straight into Morse.',
  speakAction: 'Tap to speak',
  scanBusy: 'Analyzing…',
  scanNothing: 'No Morse found. Frame the dots and dashes up close, on a plain background.',
  listenStop: 'Stop listening',
  listenHint: 'Listening… Bring the microphone close to the sound.',
  speakStop: 'Stop',
  speakHint: 'Speak, the translation appears live.',
  errPermission: 'Access denied. Allow it in the phone or browser settings.',
  errNeedsBuild: 'This feature needs the installed app (APK), it does not work in Expo Go.',
  errBrowser: 'This browser does not support it. Try Chrome or Edge.',
  errFailed: 'Something went wrong, try again.',

  updateAvailable: 'New version available',
  updateInstall: 'Install',
  dismiss: 'Later',
};

export type Lang = 'fr' | 'en';
const STRINGS: Record<Lang, Strings> = { fr, en };

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: Strings };
const LangContext = createContext<Ctx>({ lang: 'fr', setLang: () => {}, t: fr });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('fr');
  const value = useMemo(() => ({ lang, setLang, t: STRINGS[lang] }), [lang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
