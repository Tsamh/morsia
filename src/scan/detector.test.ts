import { textToMorse } from '../morse';
import { decodeMorseImage, gapThresholds } from './detector';

type Opts = { dot?: number; gap?: number; letterGap?: number; wordGap?: number; ink?: number; paper?: number; slash?: boolean };

// Dessine un message morse en niveaux de gris : points ronds, traits pleins.
function draw(lines: string[], o: Opts = {}) {
  const { dot = 10, gap = dot, letterGap = 3 * dot, wordGap = 7 * dot, ink = 30, paper = 235, slash = false } = o;
  const w = 1800;
  const h = 60 + lines.length * dot * 6;
  const img = new Uint8Array(w * h).fill(paper);
  // Un degrade simule un eclairage inegal.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) img[y * w + x] = Math.max(0, paper - Math.round((x / w) * 60));

  const rect = (x0: number, y0: number, rw: number, rh: number, round: boolean) => {
    for (let y = y0; y < y0 + rh; y++)
      for (let x = x0; x < x0 + rw; x++) {
        if (round && (x - x0 - rw / 2 + 0.5) ** 2 + (y - y0 - rh / 2 + 0.5) ** 2 > (rw / 2) ** 2) continue;
        img[y * w + x] = ink;
      }
  };

  lines.forEach((line, li) => {
    const y = 30 + li * dot * 6;
    let x = 30;
    textToMorse(line)
      .split(' / ')
      .forEach((word, wi) => {
        if (wi > 0) {
          if (slash) {
            x += 3 * dot;
            rect(x, y - dot * 1.5, Math.max(2, dot / 3), dot * 4, false);
            x += 3 * dot;
          } else x += wordGap - letterGap;
        }
        word.split(' ').forEach((letter, l) => {
          if (l > 0 || wi > 0) x += letterGap;
          [...letter].forEach((s, i) => {
            if (i > 0) x += gap;
            const len = s === '-' ? 3 * dot : dot;
            rect(x, y, len, dot, s === '.');
            x += len;
          });
        });
      });
  });
  return { img, w, h };
}

const read = (d: ReturnType<typeof draw>) => decodeMorseImage(d.img, d.w, d.h);

test('lit SOS dessine a l encre sur papier', () => {
  const r = read(draw(['SOS']));
  expect(r.morse).toBe('... --- ...');
  expect(r.text).toBe('SOS');
  expect(r.confidence).toBe(1);
});

test('lit plusieurs mots et plusieurs lignes', () => {
  expect(read(draw(['HELLO WORLD', 'MORSE'])).text).toBe('HELLO WORLD MORSE');
});

test('lit une image claire sur fond sombre', () => {
  expect(read(draw(['MORSE CODE'], { ink: 240, paper: 25 })).text).toBe('MORSE CODE');
});

test('comprend les barres obliques entre les mots', () => {
  expect(read(draw(['SOS SOS'], { slash: true })).text).toBe('SOS SOS');
});

test('supporte un espacement de texte tape (ecarts larges entre symboles)', () => {
  expect(read(draw(['PARIS'], { dot: 6, gap: 14, letterGap: 40 })).text).toBe('PARIS');
});

test('ne trouve rien sur une page blanche', () => {
  const img = new Uint8Array(300 * 200).fill(230);
  expect(decodeMorseImage(img, 300, 200)).toEqual({ morse: '', text: '', marks: 0, confidence: 0 });
});

test('classe les ecarts en lettres et mots', () => {
  const [letter, word] = gapThresholds([10, 10, 30, 10, 70, 10, 30]);
  expect(letter).toBeGreaterThan(10);
  expect(letter).toBeLessThan(30);
  expect(word).toBeGreaterThan(30);
  expect(word).toBeLessThan(70);
});
