// Genere assets/tone.wav : une seconde de sinusoide a 650 Hz, 16 bits mono.
// 650 periodes tiennent exactement dans une seconde, la boucle est donc sans couture.
import { writeFileSync } from 'node:fs';

const rate = 44100;
const freq = 650;
const samples = rate;
const data = Buffer.alloc(samples * 2);
for (let i = 0; i < samples; i++) {
  const v = Math.sin((2 * Math.PI * freq * i) / rate) * 0.4;
  data.writeInt16LE(Math.round(v * 32767), i * 2);
}

const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + data.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20); // PCM
header.writeUInt16LE(1, 22); // mono
header.writeUInt32LE(rate, 24);
header.writeUInt32LE(rate * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(data.length, 40);

writeFileSync(new URL('../assets/tone.wav', import.meta.url), Buffer.concat([header, data]));
console.log('assets/tone.wav ecrit');
