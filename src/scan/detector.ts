// Lecture du morse sur une image, en TypeScript pur : meme code sur Android,
// iOS et web, sans serveur ni modele d IA.
//
// 1. Seuillage adaptatif (Bradley) : chaque pixel est compare a la moyenne de
//    son voisinage, ce qui resiste aux ombres et a l eclairage inegal.
// 2. Composantes connexes : chaque tache d encre devient une marque.
// 3. Forme : une tache ronde est un point, une tache allongee un trait,
//    une barre haute ("/" ou "|") separe les mots.
// 4. Les marques sont rangees par lignes puis de gauche a droite. Les ecarts
//    entre marques sont classes en trois familles (meme lettre, nouvelle
//    lettre, nouveau mot) par seuillage d Otsu sur leur logarithme.
import { morseToText } from '../morse';

export type ScanResult = { morse: string; text: string; marks: number; confidence: number };

type Blob = { x0: number; y0: number; x1: number; y1: number; area: number };
type Mark = Blob & { kind: '.' | '-' | '/'; cx: number; cy: number; w: number; h: number };

export function rgbaToGray(rgba: ArrayLike<number>, width: number, height: number) {
  const gray = new Uint8Array(width * height);
  for (let i = 0, j = 0; i < gray.length; i++, j += 4) {
    gray[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
  }
  return gray;
}

export function decodeMorseImage(gray: Uint8Array, width: number, height: number): ScanResult {
  const empty: ScanResult = { morse: '', text: '', marks: 0, confidence: 0 };
  const ink = binarize(gray, width, height);
  const marks = classify(components(ink, width, height), width, height);
  if (marks.length === 0) return empty;

  const lines = groupLines(marks);
  const gaps = lines.flatMap((line) => gapsOf(line.filter((m) => m.kind !== '/')));
  const [letterGap, wordGap] = gapThresholds(gaps);

  const words: string[] = [];
  for (const line of lines) {
    let letter = '';
    let tokens: string[] = [];
    const flushWord = () => {
      if (letter) tokens.push(letter);
      if (tokens.length) words.push(tokens.join(' '));
      letter = '';
      tokens = [];
    };
    let prev: Mark | null = null;
    for (const m of line) {
      if (m.kind === '/') {
        flushWord();
        prev = null;
        continue;
      }
      if (prev) {
        const gap = Math.max(0, m.x0 - prev.x1);
        if (gap >= wordGap) flushWord();
        else if (gap >= letterGap && letter) {
          tokens.push(letter);
          letter = '';
        }
      }
      letter += m.kind;
      prev = m;
    }
    flushWord(); // une fin de ligne termine le mot
  }

  const morse = words.join(' / ');
  const text = morseToText(morse);
  const letters = text.replace(/\s/g, '');
  const confidence = letters ? (letters.length - (letters.match(/\?/g)?.length ?? 0)) / letters.length : 0;
  return { morse, text, marks: marks.filter((m) => m.kind !== '/').length, confidence };
}

// --- 1. Seuillage -----------------------------------------------------------

function binarize(gray: Uint8Array, w: number, h: number) {
  // Fond sombre et encre claire : on inverse pour toujours chercher l encre sombre.
  let sum = 0;
  for (let i = 0; i < gray.length; i++) sum += gray[i];
  const invert = sum / gray.length < 110;

  // Image integrale pour la moyenne locale en temps constant.
  const integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      const v = invert ? 255 - gray[y * w + x] : gray[y * w + x];
      row += v;
      integral[(y + 1) * (w + 1) + x + 1] = integral[y * (w + 1) + x + 1] + row;
    }
  }

  const r = Math.max(4, Math.round(Math.max(w, h) / 16));
  const ink = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const ya = Math.max(0, y - r);
    const yb = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const xa = Math.max(0, x - r);
      const xb = Math.min(w, x + r + 1);
      const area = (xb - xa) * (yb - ya);
      const s =
        integral[yb * (w + 1) + xb] - integral[ya * (w + 1) + xb] - integral[yb * (w + 1) + xa] + integral[ya * (w + 1) + xa];
      const v = invert ? 255 - gray[y * w + x] : gray[y * w + x];
      // Plus sombre que 85 % de la moyenne locale, et vraiment contraste.
      if (v * area < s * 0.85 && s / area - v > 25) ink[y * w + x] = 1;
    }
  }
  return ink;
}

// --- 2. Taches d encre ------------------------------------------------------

function components(ink: Uint8Array, w: number, h: number): Blob[] {
  const seen = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  const blobs: Blob[] = [];
  for (let start = 0; start < ink.length; start++) {
    if (!ink[start] || seen[start]) continue;
    let top = 0;
    stack[top++] = start;
    seen[start] = 1;
    const b: Blob = { x0: w, y0: h, x1: 0, y1: 0, area: 0 };
    while (top) {
      const p = stack[--top];
      const x = p % w;
      const y = (p - x) / w;
      b.area++;
      if (x < b.x0) b.x0 = x;
      if (x > b.x1) b.x1 = x;
      if (y < b.y0) b.y0 = y;
      if (y > b.y1) b.y1 = y;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const q = ny * w + nx;
          if (ink[q] && !seen[q]) {
            seen[q] = 1;
            stack[top++] = q;
          }
        }
      }
    }
    b.x1 += 1; // bornes exclusives
    b.y1 += 1;
    blobs.push(b);
  }
  return blobs;
}

// --- 3. Forme de chaque tache ----------------------------------------------

function classify(blobs: Blob[], w: number, h: number): Mark[] {
  const minArea = Math.max(4, w * h * 0.00002);
  const candidates = blobs
    .map((b) => ({ ...b, w: b.x1 - b.x0, h: b.y1 - b.y0, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 }))
    .filter(
      (b) =>
        b.area >= minArea &&
        b.w < w * 0.5 &&
        b.h < h * 0.5 &&
        // Une tache coupee par le bord de l image est en general du decor.
        b.x0 > 0 &&
        b.y0 > 0 &&
        b.x1 < w &&
        b.y1 < h,
    );

  // Points et traits pleins : leur epaisseur commune sert d etalon.
  const solid = candidates.filter((b) => b.area / (b.w * b.h) >= 0.5 && b.w / b.h >= 0.55);
  if (solid.length === 0) return [];
  const thick = median(solid.map((b) => b.h));

  const marks: Mark[] = [];
  for (const b of candidates) {
    const fill = b.area / (b.w * b.h);
    const aspect = b.w / b.h;
    if (fill >= 0.5 && aspect >= 0.55 && b.h >= thick * 0.4 && b.h <= thick * 2.2) {
      marks.push({ ...b, kind: aspect >= 1.7 ? '-' : '.' });
    } else if (aspect < 0.8 && b.h >= thick * 1.6 && b.h <= thick * 8 && fill >= 0.15) {
      marks.push({ ...b, kind: '/' }); // separateur de mots
    }
  }
  return marks;
}

// --- 4. Lignes et ecarts ----------------------------------------------------

function groupLines(marks: Mark[]): Mark[][] {
  const thick = median(marks.filter((m) => m.kind !== '/').map((m) => m.h)) || 1;
  const lines: { cy: number; items: Mark[] }[] = [];
  for (const m of [...marks].sort((a, b) => a.cy - b.cy)) {
    const line = lines.find((l) => Math.abs(l.cy - m.cy) <= thick * 1.2);
    if (line) {
      line.items.push(m);
      line.cy = line.items.reduce((s, x) => s + x.cy, 0) / line.items.length;
    } else lines.push({ cy: m.cy, items: [m] });
  }
  return lines.sort((a, b) => a.cy - b.cy).map((l) => l.items.sort((a, b) => a.x0 - b.x0));
}

function gapsOf(line: Mark[]) {
  const gaps: number[] = [];
  for (let i = 1; i < line.length; i++) gaps.push(Math.max(1, line[i].x0 - line[i - 1].x1));
  return gaps;
}

// Seuils "nouvelle lettre" et "nouveau mot" deduits des ecarts eux memes.
export function gapThresholds(gaps: number[]): [number, number] {
  if (gaps.length === 0) return [Infinity, Infinity];
  const first = split(gaps, 1.8);
  if (!first) return [Infinity, Infinity]; // un seul type d ecart : une seule lettre par ligne de mot
  const lower = gaps.filter((g) => g < first);
  const upper = gaps.filter((g) => g >= first);
  const low = split(lower, 2);
  if (low) return [low, first]; // les plus grands ecarts separent les mots
  const up = split(upper, 1.6);
  return [first, up ?? Infinity];
}

// Otsu sur le logarithme des ecarts. Retourne le seuil si les deux groupes
// sont nettement distincts (rapport de leurs moyennes superieur a minRatio).
function split(values: number[], minRatio: number): number | null {
  if (values.length < 2) return null;
  const v = values.map((x) => Math.log(x)).sort((a, b) => a - b);
  let best = -1;
  let at = 0;
  for (let i = 1; i < v.length; i++) {
    const a = v.slice(0, i);
    const b = v.slice(i);
    const ma = a.reduce((s, x) => s + x, 0) / a.length;
    const mb = b.reduce((s, x) => s + x, 0) / b.length;
    const score = a.length * b.length * (mb - ma) ** 2;
    if (score > best) {
      best = score;
      at = i;
    }
  }
  const ma = v.slice(0, at).reduce((s, x) => s + x, 0) / at;
  const mb = v.slice(at).reduce((s, x) => s + x, 0) / (v.length - at);
  if (Math.exp(mb - ma) < minRatio) return null;
  return Math.exp((v[at - 1] + v[at]) / 2);
}

function median(values: number[]) {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}
