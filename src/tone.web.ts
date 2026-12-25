// Son dans le navigateur : un oscillateur Web Audio, sans latence.
import { useEffect, useMemo, useRef } from 'react';

const FREQUENCY = 650;
const RAMP = 0.006; // fondu de 6 ms pour eviter les claquements

export type Tone = { start: () => void; stop: () => void };

export function useTone(): Tone {
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  // A la fermeture (demontage, rechargement a chaud), on oublie aussi le
  // contexte : sinon les sons suivants partiraient dans un contexte ferme, muet.
  useEffect(
    () => () => {
      void ctxRef.current?.close();
      ctxRef.current = null;
      gainRef.current = null;
    },
    [],
  );

  return useMemo(() => {
    const ensure = () => {
      if (!ctxRef.current || ctxRef.current.state === 'closed') {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = FREQUENCY;
        gain.gain.value = 0;
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        ctxRef.current = ctx;
        gainRef.current = gain;
      }
      // Le navigateur suspend l audio tant qu il n y a pas eu de geste utilisateur.
      if (ctxRef.current.state === 'suspended') void ctxRef.current.resume();
      return { ctx: ctxRef.current, gain: gainRef.current! };
    };

    return {
      start() {
        const { ctx, gain } = ensure();
        const t = ctx.currentTime;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(gain.gain.value, t);
        gain.gain.linearRampToValueAtTime(0.35, t + RAMP);
      },
      stop() {
        const { ctx, gain } = ensure();
        const t = ctx.currentTime;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(gain.gain.value, t);
        gain.gain.linearRampToValueAtTime(0, t + RAMP);
      },
    };
  }, []);
}
