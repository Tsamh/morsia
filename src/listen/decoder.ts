// Decodeur de morse sonore, en TypeScript pur : il marche pareil sur Android,
// iOS et web, et se teste sans micro.
//
// 1. Le son est coupe en blocs de 10 ms.
// 2. Pour chaque bloc, l algorithme de Goertzel mesure l energie a plusieurs
//    frequences entre 400 et 1200 Hz : la tonalite la plus forte est retenue.
// 3. Une tonalite est "allumee" si elle depasse nettement le bruit de fond et
//    concentre l essentiel de l energie du bloc (la voix ou un bruit large sont ignores).
// 4. Les durees des sons et des silences donnent les points, les traits et les
//    separations. La vitesse de l emetteur est apprise au fil de l ecoute.
import { morseToText } from '../morse';

export type DecoderUpdate = {
  morse: string; // lettres separees par un espace, mots par " / "
  text: string;
  tone: boolean; // tonalite entendue en ce moment
  level: number; // niveau du signal au dessus du bruit, de 0 a 1
};

const BLOCK_MS = 10;
const FREQS = Array.from({ length: 17 }, (_, i) => 400 + i * 50);
const ON_DB = 15; // marge au dessus du bruit pour allumer
const OFF_DB = 9; // marge en dessous de laquelle on eteint (hysteresis)
const MIN_AMP = 0.002; // en dessous, c est du silence quel que soit le bruit
const MIN_PURITY = 0.3; // part de l energie du bloc portee par la tonalite
const MIN_MARK_MS = 25; // plus court : un parasite

export class MorseAudioDecoder {
  private readonly size: number;
  private readonly coeffs: number[];
  private readonly buf: Float32Array;
  private fill = 0;

  private floor = Number.NaN; // bruit de fond en dB
  private on = false;
  private streak = 0; // blocs consecutifs qui contredisent l etat actuel
  private segStart = 0; // debut du son ou du silence en cours (ms)
  private t = 0; // temps ecoule (ms)

  // Durees typiques apprises : depart a environ 15 mots par minute.
  private dotMs = 80;
  private dashMs = 240;

  private code = ''; // lettre en cours
  private tokens: string[] = []; // lettres terminees et separateurs "/"
  private letterDone = true;
  private wordDone = true;
  private level = 0;
  private lastEmit = 0;

  constructor(
    sampleRate: number,
    private readonly onUpdate?: (u: DecoderUpdate) => void,
  ) {
    this.size = Math.max(32, Math.round((sampleRate * BLOCK_MS) / 1000));
    this.coeffs = FREQS.map((f) => 2 * Math.cos((2 * Math.PI * f) / sampleRate));
    this.buf = new Float32Array(this.size);
  }

  push(samples: ArrayLike<number>) {
    for (let i = 0; i < samples.length; i++) {
      this.buf[this.fill++] = samples[i];
      if (this.fill === this.size) {
        this.fill = 0;
        this.block();
      }
    }
  }

  get morse() {
    const parts = this.code ? [...this.tokens, this.code] : this.tokens;
    return parts.join(' ').replace(/\s*\/\s*$/, '');
  }

  get text() {
    return morseToText(this.morse);
  }

  reset() {
    this.tokens = [];
    this.code = '';
    this.letterDone = true;
    this.wordDone = true;
    this.emit(true);
  }

  private block() {
    const n = this.size;
    let energy = 0;
    for (let i = 0; i < n; i++) energy += this.buf[i] * this.buf[i];

    // Goertzel : puissance de chaque frequence candidate, on garde la plus forte.
    let best = 0;
    for (const coeff of this.coeffs) {
      let s1 = 0;
      let s2 = 0;
      for (let i = 0; i < n; i++) {
        const s0 = this.buf[i] + coeff * s1 - s2;
        s2 = s1;
        s1 = s0;
      }
      const power = s1 * s1 + s2 * s2 - coeff * s1 * s2;
      if (power > best) best = power;
    }
    const amp = (2 * Math.sqrt(best)) / n; // amplitude estimee de la tonalite
    const purity = energy > 0 ? (amp * amp * n) / 2 / energy : 0;
    const db = 20 * Math.log10(amp + 1e-9);

    if (Number.isNaN(this.floor)) this.floor = db;
    // Le bruit de fond descend vite et ne remonte que lentement, jamais pendant un son.
    if (db < this.floor) this.floor += (db - this.floor) * 0.3;
    else if (!this.on) this.floor += (db - this.floor) * 0.004;

    const above = db - this.floor;
    this.level = Math.max(0, Math.min(1, above / 40));
    const wantOn = above > ON_DB && amp > MIN_AMP && purity > MIN_PURITY;
    const wantOff = above < OFF_DB || amp < MIN_AMP || purity < MIN_PURITY / 2;

    this.t += BLOCK_MS;
    // Il faut 2 blocs de suite pour changer d etat : un parasite isole ne compte pas.
    const flip = this.on ? wantOff : wantOn;
    this.streak = flip ? this.streak + 1 : 0;
    if (this.streak >= 2) {
      const at = this.t - BLOCK_MS; // le changement a commence au bloc precedent
      if (this.on) this.endMark(at - this.segStart);
      this.on = !this.on;
      this.segStart = at;
      this.streak = 0;
      this.emit(true);
    }

    if (!this.on) this.silence(this.t - this.segStart);
    this.emit(false);
  }

  private get unit() {
    return (this.dotMs + this.dashMs / 3) / 2;
  }

  private endMark(ms: number) {
    if (ms < MIN_MARK_MS) return;
    const isDash = ms > Math.sqrt(this.dotMs * this.dashMs);
    const mix = (a: number, b: number, k: number) => a + (b - a) * k;
    if (isDash) {
      this.dashMs = mix(this.dashMs, ms, 0.35);
      this.dotMs = mix(this.dotMs, this.dashMs / 3, 0.1);
    } else {
      this.dotMs = mix(this.dotMs, ms, 0.35);
      this.dashMs = mix(this.dashMs, this.dotMs * 3, 0.1);
    }
    this.code += isDash ? '-' : '.';
    this.letterDone = false;
    this.wordDone = false;
  }

  private silence(ms: number) {
    if (!this.letterDone && ms > 2.2 * this.unit) {
      this.tokens.push(this.code);
      this.code = '';
      this.letterDone = true;
      this.emit(true);
    }
    if (this.letterDone && !this.wordDone && ms > 5 * this.unit) {
      this.tokens.push('/');
      this.wordDone = true;
      this.emit(true);
    }
  }

  private emit(force: boolean) {
    if (!this.onUpdate) return;
    if (!force && this.t - this.lastEmit < 60) return; // le niveau suffit a ~16 images/s
    this.lastEmit = this.t;
    this.onUpdate({ morse: this.morse, text: this.text, tone: this.on, level: this.level });
  }
}
