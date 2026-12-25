// Lecture sonore d une chaine morse (". -" lettres separees par un espace,
// mots par "/"), avec des rappels pour allumer le panneau ou surligner le texte.
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Tone } from './tone';

export const UNIT_MS = 90; // duree d un point

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Callbacks = {
  onCode?: (codeSoFar: string) => void; // symboles deja joues de la lettre en cours
  onToken?: (index: number | null) => void; // index de la lettre en cours
};

export function useMorsePlayer(tone: Tone) {
  const [playing, setPlaying] = useState(false);
  const token = useRef(0);

  const stop = useCallback(() => {
    token.current++;
    tone.stop();
    setPlaying(false);
  }, [tone]);

  useEffect(() => () => stop(), [stop]);

  const play = useCallback(
    async (morse: string, cb: Callbacks = {}) => {
      stop();
      const mine = token.current;
      const alive = () => token.current === mine;
      const tokens = morse.trim().split(/\s+/).filter(Boolean);
      if (tokens.length === 0) return;
      setPlaying(true);

      for (let i = 0; i < tokens.length; i++) {
        if (!alive()) return;
        const tk = tokens[i];
        cb.onToken?.(i);
        if (tk === '/') {
          await sleep(UNIT_MS * 4); // + 3 unites deja comptees = 7 entre deux mots
          continue;
        }
        let shown = '';
        for (const s of tk) {
          if (!alive()) return;
          if (s !== '.' && s !== '-') continue;
          shown += s;
          cb.onCode?.(shown);
          tone.start();
          await sleep(s === '.' ? UNIT_MS : UNIT_MS * 3);
          tone.stop();
          await sleep(UNIT_MS);
        }
        await sleep(UNIT_MS * 2);
        if (!alive()) return;
        cb.onCode?.('');
      }
      if (alive()) {
        cb.onToken?.(null);
        setPlaying(false);
      }
    },
    [stop, tone],
  );

  return { playing, play, stop };
}
