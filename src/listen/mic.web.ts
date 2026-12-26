// Micro dans le navigateur. On ouvre le micro nous memes plutot que via
// audio-studio : ses reglages web activent la suppression de bruit, qui
// efface justement une tonalite continue comme le morse.
import { useMemo, useRef } from 'react';

import type { Mic } from './micTypes';

export function useMic(): Mic {
  const stopRef = useRef<(() => void) | null>(null);

  return useMemo<Mic>(
    () => ({
      available: typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia,
      async start(onSamples) {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
          });
        } catch {
          return 'permission';
        }
        const ctx = new AudioContext();
        const source = ctx.createMediaStreamSource(stream);
        const proc = ctx.createScriptProcessor(2048, 1, 1);
        const mute = ctx.createGain();
        mute.gain.value = 0; // relie a la sortie pour que le traitement tourne, sans bruit
        proc.onaudioprocess = (e) => onSamples(new Float32Array(e.inputBuffer.getChannelData(0)), ctx.sampleRate);
        source.connect(proc);
        proc.connect(mute);
        mute.connect(ctx.destination);
        stopRef.current = () => {
          proc.onaudioprocess = null;
          source.disconnect();
          proc.disconnect();
          stream.getTracks().forEach((t) => t.stop());
          void ctx.close();
        };
        return 'ok';
      },
      async stop() {
        stopRef.current?.();
        stopRef.current = null;
      },
    }),
    [],
  );
}
