// Son sur telephone : une tonalite en boucle (assets/tone.wav) jouee tant
// que le bouton est enfonce. Le fichier est genere par scripts/generate-tone.mjs.
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useEffect, useMemo } from 'react';

export type Tone = { start: () => void; stop: () => void };

export function useTone(): Tone {
  const player = useAudioPlayer(require('../assets/tone.wav'));

  useEffect(() => {
    player.loop = true;
    void setAudioModeAsync({ playsInSilentMode: true });
  }, [player]);

  return useMemo(
    () => ({
      start() {
        void player.seekTo(0);
        player.play();
      },
      stop() {
        player.pause();
      },
    }),
    [player],
  );
}
