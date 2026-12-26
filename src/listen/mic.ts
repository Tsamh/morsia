// Micro sur Android et iOS : son brut en continu via @siteed/audio-studio.
// Ce module natif est absent d Expo Go : on le charge sans planter et
// l ecran affiche alors qu il faut l application installee.
import { useMemo, useRef } from 'react';

import type { Mic } from './micTypes';

type Lib = typeof import('@siteed/audio-studio');
let lib: Lib | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  lib = require('@siteed/audio-studio') as Lib;
} catch {
  lib = null;
}

const noRecorder = () => null;

export function useMic(): Mic {
  // lib ne change jamais pendant la vie de l app : l appel du hook reste stable.
  const recorder = (lib ? lib.useAudioRecorder : noRecorder)();
  const recRef = useRef(recorder);
  recRef.current = recorder;

  return useMemo<Mic>(
    () => ({
      available: !!lib,
      async start(onSamples) {
        const rec = recRef.current;
        if (!lib || !rec) return 'unavailable';
        const perm = await lib.AudioStudioModule.requestPermissionsAsync();
        if (!perm.granted) return 'permission';
        let rate = 16000;
        const res = await rec.startRecording({
          sampleRate: 16000,
          channels: 1,
          encoding: 'pcm_16bit',
          interval: 50,
          streamFormat: 'float32',
          keepFullAnalysis: false,
          output: { primary: { enabled: false } },
          onAudioStream: async (e) => {
            if (e.data instanceof Float32Array) onSamples(e.data, rate);
            else if (Array.isArray(e.data)) onSamples(Float32Array.from(e.data as number[]), rate); // iOS
          },
        });
        rate = res.sampleRate ?? 16000;
        return 'ok';
      },
      async stop() {
        const rec = recRef.current;
        if (rec?.isRecording) await rec.stopRecording();
      },
    }),
    [],
  );
}
