// Logique pure du code morse : table, decodage, traduction de textes.
// Aucune dependance a React, pour pouvoir etre testee seule.

export type Symbol = '.' | '-';

export const LETTERS: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.',
  H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.',
  O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-',
  V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
};

export const DIGITS: Record<string, string> = {
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
};

export const PUNCTUATION: Record<string, string> = {
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--',
  '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...',
  ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '"': '.-..-.',
  '@': '.--.-.',
};

// Les lettres seules : c est ce que represente l arbre du panneau.
export const LETTER_TO_CODE = LETTERS;

export const CHAR_TO_CODE: Record<string, string> = { ...LETTERS, ...DIGITS, ...PUNCTUATION };

export const CODE_TO_CHAR: Record<string, string> = Object.fromEntries(
  Object.entries(CHAR_TO_CODE).map(([ch, code]) => [code, ch]),
);

// Seuil (ms) entre un point et un trait quand on tient le bouton.
export const DASH_THRESHOLD_MS = 200;
// Silence (ms) apres lequel la lettre en cours est validee.
export const LETTER_GAP_MS = 650;
// Silence (ms) apres lequel un espace est ajoute au message.
export const WORD_GAP_MS = 1600;

export function classifyPress(durationMs: number, threshold = DASH_THRESHOLD_MS): Symbol {
  return durationMs < threshold ? '.' : '-';
}

// Caractere correspondant a un code, ou '?' si le code n existe pas.
export function decode(code: string): string {
  return CODE_TO_CHAR[code] ?? '?';
}

// Retire les accents : "é" devient "E", pour que le francais passe en morse.
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/[“”«»]/g, '"')
    .toUpperCase();
}

// Code d un caractere, ou chaine vide s il n en a pas.
export function encode(ch: string): string {
  return CHAR_TO_CODE[normalize(ch)] ?? '';
}

// Texte vers morse : lettres separees par un espace, mots par " / ".
// Les caracteres sans equivalent sont ignores.
export function textToMorse(text: string): string {
  return normalize(text)
    .split(/\s+/)
    .map((word) =>
      word
        .split('')
        .map((ch) => CHAR_TO_CODE[ch])
        .filter(Boolean)
        .join(' '),
    )
    .filter((w) => w !== '')
    .join(' / ');
}

// Morse vers texte. Accepte aussi les symboles typographiques (· − _ •)
// et les mots separes par "/", "|" ou plusieurs espaces.
export function morseToText(morse: string): string {
  const clean = morse
    .replace(/[·•∙]/g, '.')
    .replace(/[−–—_]/g, '-')
    .replace(/\s*[/|]\s*/g, '   ')
    .trim();
  if (clean === '') return '';
  return clean
    .split(/\s{3,}/)
    .map((word) => word.split(/\s+/).map(decode).join(''))
    .join(' ');
}

// Vrai si la saisie ressemble a du morse plutot qu a du texte.
export function looksLikeMorse(input: string): boolean {
  const t = input.trim();
  return t !== '' && /^[.\-·•−–—_\s/|]+$/.test(t);
}

// Tous les prefixes non vides d un code : '.-.' donne ['.', '.-', '.-.'].
// Ce sont les noeuds de l arbre a allumer pour suivre le chemin.
export function prefixes(code: string): string[] {
  const out: string[] = [];
  for (let i = 1; i <= code.length; i++) out.push(code.slice(0, i));
  return out;
}

// Vrai si au moins une lettre de l arbre commence par ce code.
export function isValidPrefix(code: string): boolean {
  if (code === '') return true;
  return Object.values(LETTERS).some((c) => c.startsWith(code));
}

// Code lisible avec les vrais symboles : '.-' devient '· −'.
export function prettyCode(code: string): string {
  return code
    .split('')
    .map((s) => (s === '.' ? '·' : s === '-' ? '−' : s))
    .join(' ');
}
