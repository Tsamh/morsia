export type MicStart = 'ok' | 'permission' | 'unavailable';

export type Mic = {
  available: boolean;
  start: (onSamples: (samples: Float32Array, sampleRate: number) => void) => Promise<MicStart>;
  stop: () => Promise<void>;
};
