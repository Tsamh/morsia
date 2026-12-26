import { textToMorse } from '../morse';
import { MorseAudioDecoder } from './decoder';

// Fabrique le signal sonore d un message : tonalite pure, bruit blanc leger.
function synth(text: string, { unit = 80, freq = 700, rate = 16000, noise = 0.01, amp = 0.5 } = {}) {
  const parts: [boolean, number][] = [[false, 300]];
  const words = textToMorse(text).split(' / ');
  words.forEach((word, w) => {
    if (w > 0) parts.push([false, 7 * unit]);
    word.split(' ').forEach((letter, l) => {
      if (l > 0) parts.push([false, 3 * unit]);
      [...letter].forEach((s, i) => {
        if (i > 0) parts.push([false, unit]);
        parts.push([true, s === '-' ? 3 * unit : unit]);
      });
    });
  });
  parts.push([false, 1500]);

  const total = parts.reduce((n, [, ms]) => n + Math.round((ms * rate) / 1000), 0);
  const out = new Float32Array(total);
  let k = 0;
  let seed = 1;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (const [on, ms] of parts) {
    const n = Math.round((ms * rate) / 1000);
    for (let i = 0; i < n; i++, k++) {
      out[k] = (on ? amp * Math.sin((2 * Math.PI * freq * k) / rate) : 0) + noise * rand();
    }
  }
  return out;
}

function decode(signal: Float32Array, rate = 16000) {
  const d = new MorseAudioDecoder(rate);
  // Le micro livre le son par petits paquets.
  for (let i = 0; i < signal.length; i += 800) d.push(signal.subarray(i, i + 800));
  return d;
}

test('decode SOS a la vitesse par defaut', () => {
  const d = decode(synth('SOS'));
  expect(d.morse).toBe('... --- ...');
  expect(d.text).toBe('SOS');
});

test('decode plusieurs mots', () => {
  expect(decode(synth('HELLO WORLD')).text).toBe('HELLO WORLD');
});

test('s adapte a une emission lente et a une autre frequence', () => {
  expect(decode(synth('MORSE', { unit: 160, freq: 550 })).text).toBe('MORSE');
});

test('s adapte a une emission rapide en 44,1 kHz', () => {
  expect(decode(synth('PARIS', { unit: 50, freq: 900, rate: 44100 }), 44100).text).toBe('PARIS');
});

test('reste fiable avec du bruit et un signal faible', () => {
  expect(decode(synth('TEST', { amp: 0.08, noise: 0.02 })).text).toBe('TEST');
});

test('n invente rien dans le bruit seul', () => {
  const d = new MorseAudioDecoder(16000);
  let seed = 7;
  const noise = new Float32Array(16000 * 3).map(() => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.2);
  d.push(noise);
  expect(d.morse).toBe('');
});

test('signale les changements a l interface', () => {
  const updates: string[] = [];
  const d = new MorseAudioDecoder(16000, (u) => updates.push(u.text));
  d.push(synth('E'));
  expect(updates.at(-1)).toBe('E');
});
