import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

/**
 * Genere les icones de l application, sans dependance externe.
 * Motif : un point vert et un trait rouge, les deux symboles du morse,
 * sur fond sombre (couleurs reprises du theme et du panneau).
 *
 * Usage : node scripts/generate-icons.mjs
 */

const HAUT = [24, 28, 37]; // degrade du fond, de haut en bas
const BAS = [10, 12, 16];
const VERT = [61, 220, 99];
const ROUGE = [255, 90, 54];
const BLANC = [255, 255, 255];

// Geometrie en fraction de la taille. Le motif reste dans le disque central
// de 66 % garanti visible sur les icones adaptatives Android.
const POINT = { cx: 0.345, cy: 0.5, r: 0.085 };
const TRAIT = { cx: 0.605, cy: 0.5, hw: 0.135, hh: 0.085, r: 0.035 };
const SS = 4; // sur echantillonnage pour l anticrenelage

function dansTrait(x, y) {
  const dx = Math.abs(x - TRAIT.cx);
  const dy = Math.abs(y - TRAIT.cy);
  if (dx > TRAIT.hw || dy > TRAIT.hh) return false;
  const ix = dx - (TRAIT.hw - TRAIT.r);
  const iy = dy - (TRAIT.hh - TRAIT.r);
  if (ix <= 0 || iy <= 0) return true;
  return ix * ix + iy * iy <= TRAIT.r * TRAIT.r;
}

function dansPoint(x, y) {
  return (x - POINT.cx) ** 2 + (y - POINT.cy) ** 2 <= POINT.r ** 2;
}

// fond : true (degrade), false (transparent) ; mono : motif tout blanc
function dessiner(taille, { fond, motif = true, mono = false, echelle = 1 }) {
  const px = Buffer.alloc(taille * taille * 4);
  for (let y = 0; y < taille; y++) {
    for (let x = 0; x < taille; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          // coordonnees normalisees, motif mis a l echelle autour du centre
          const u = (x + (sx + 0.5) / SS) / taille;
          const v = (y + (sy + 0.5) / SS) / taille;
          const mu = 0.5 + (u - 0.5) / echelle;
          const mv = 0.5 + (v - 0.5) / echelle;
          let c = null;
          if (motif && dansPoint(mu, mv)) c = mono ? BLANC : VERT;
          else if (motif && dansTrait(mu, mv)) c = mono ? BLANC : ROUGE;
          else if (fond) c = HAUT.map((h, i) => h + (BAS[i] - h) * v);
          if (c) {
            r += c[0]; g += c[1]; b += c[2]; a += 255;
          }
        }
      }
      const n = SS * SS;
      const o = (y * taille + x) * 4;
      if (a > 0) {
        px[o] = Math.round(r / (a / 255));
        px[o + 1] = Math.round(g / (a / 255));
        px[o + 2] = Math.round(b / (a / 255));
      }
      px[o + 3] = Math.round(a / n);
    }
  }
  return png(taille, px);
}

function crc32(buf) {
  let c = ~0;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function png(taille, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(taille, 0);
  ihdr.writeUInt32BE(taille, 4);
  ihdr[8] = 8; // 8 bits
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((taille * 4 + 1) * taille);
  for (let y = 0; y < taille; y++) {
    raw[y * (taille * 4 + 1)] = 0;
    rgba.copy(raw, y * (taille * 4 + 1) + 1, y * taille * 4, (y + 1) * taille * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const out = (nom, buf) => {
  writeFileSync(new URL(`../assets/${nom}`, import.meta.url), buf);
  console.log(`assets/${nom}`);
};

out('icon.png', dessiner(1024, { fond: true }));
out('android-icon-foreground.png', dessiner(1024, { fond: false, echelle: 0.85 }));
out('android-icon-background.png', dessiner(1024, { fond: true, motif: false }));
out('android-icon-monochrome.png', dessiner(1024, { fond: false, mono: true, echelle: 0.85 }));
out('splash-icon.png', dessiner(512, { fond: false }));
out('favicon.png', dessiner(64, { fond: true, echelle: 1.25 }));
