import {
  CODE_TO_CHAR,
  LETTER_TO_CODE,
  classifyPress,
  decode,
  encode,
  isValidPrefix,
  looksLikeMorse,
  morseToText,
  prefixes,
  prettyCode,
  textToMorse,
} from './morse';

describe('table morse', () => {
  it('contient les 26 lettres et des codes tous uniques', () => {
    expect(Object.keys(LETTER_TO_CODE)).toHaveLength(26);
    const codes = Object.keys(CODE_TO_CHAR);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('encode et decode dans les deux sens', () => {
    expect(encode('s')).toBe('...');
    expect(encode('é')).toBe('.');
    expect(decode('---')).toBe('O');
    expect(decode('.----')).toBe('1');
  });

  it('renvoie ? pour un code inconnu et vide pour un caractere sans code', () => {
    expect(decode('......')).toBe('?');
    expect(encode('#')).toBe('');
  });
});

describe('traduction de textes', () => {
  it('traduit un texte en morse', () => {
    expect(textToMorse('SOS')).toBe('... --- ...');
    expect(textToMorse('Salut toi')).toBe('... .- .-.. ..- - / - --- ..');
  });

  it('gere les accents francais et ignore les caracteres inconnus', () => {
    expect(textToMorse('Été')).toBe('. - .');
    expect(textToMorse('a # b')).toBe('.- / -...');
  });

  it('traduit du morse en texte', () => {
    expect(morseToText('... --- ...')).toBe('SOS');
    expect(morseToText('.... .. / - --- ..')).toBe('HI TOI');
    expect(morseToText('·− −·')).toBe('AN');
  });

  it('fait l aller retour sans perte', () => {
    const text = 'HELLO WORLD 2026';
    expect(morseToText(textToMorse(text))).toBe(text);
  });

  it('reconnait une saisie en morse', () => {
    expect(looksLikeMorse('... --- ...')).toBe(true);
    expect(looksLikeMorse('bonjour')).toBe(false);
    expect(looksLikeMorse('   ')).toBe(false);
  });
});

describe('saisie au bouton', () => {
  it('distingue point et trait selon la duree', () => {
    expect(classifyPress(80)).toBe('.');
    expect(classifyPress(199)).toBe('.');
    expect(classifyPress(200)).toBe('-');
  });
});

describe('chemin dans l arbre', () => {
  it('liste les prefixes a allumer', () => {
    expect(prefixes('.--.')).toEqual(['.', '.-', '.--', '.--.']);
    expect(prefixes('')).toEqual([]);
  });

  it('sait si un chemin existe encore', () => {
    expect(isValidPrefix('.-')).toBe(true);
    expect(isValidPrefix('.....')).toBe(false);
    expect(isValidPrefix('..--')).toBe(false);
  });

  it('affiche le code avec de vrais symboles', () => {
    expect(prettyCode('.-')).toBe('· −');
  });
});
