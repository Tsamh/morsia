// Reconnaissance vocale du systeme : Google sur Android, Apple sur iOS, le
// navigateur sur le web (expo-speech-recognition choisit tout seul).
// Le module natif est absent d Expo Go : on le charge sans planter.
import { useCallback, useEffect, useRef, useState } from 'react';

type Lib = typeof import('expo-speech-recognition');
let lib: Lib | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  lib = require('expo-speech-recognition') as Lib;
} catch {
  lib = null;
}

export type SpeechError = 'unavailable' | 'permission' | 'failed';

function isAvailable() {
  try {
    return !!lib && lib.ExpoSpeechRecognitionModule.isRecognitionAvailable();
  } catch {
    return false;
  }
}

export function useSpeech(lang: 'fr' | 'en') {
  const [listening, setListening] = useState(false);
  const [finalText, setFinalText] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<SpeechError | null>(null);
  const finalRef = useRef('');

  useEffect(() => {
    if (!lib) return;
    const m = lib.ExpoSpeechRecognitionModule;
    const subs = [
      m.addListener('start', () => setListening(true)),
      m.addListener('end', () => {
        setListening(false);
        setInterim('');
      }),
      m.addListener('result', (ev) => {
        const said = ev.results[0]?.transcript?.trim() ?? '';
        if (ev.isFinal) {
          finalRef.current = [finalRef.current, said].filter(Boolean).join(' ');
          setFinalText(finalRef.current);
          setInterim('');
        } else setInterim(said);
      }),
      m.addListener('error', (ev) => {
        // Rien entendu ou arret volontaire : ce ne sont pas des erreurs a montrer.
        if (ev.error === 'no-speech' || ev.error === 'aborted') return;
        setError(ev.error === 'not-allowed' ? 'permission' : 'failed');
      }),
    ];
    return () => {
      subs.forEach((s) => s.remove());
      try {
        m.abort();
      } catch {
        // deja arrete
      }
    };
  }, []);

  const start = useCallback(async () => {
    setError(null);
    if (!lib || !isAvailable()) return setError('unavailable');
    const m = lib.ExpoSpeechRecognitionModule;
    const perm = await m.requestPermissionsAsync();
    if (!perm.granted) return setError('permission');
    finalRef.current = '';
    setFinalText('');
    setInterim('');
    m.start({ lang: lang === 'fr' ? 'fr-FR' : 'en-US', interimResults: true, continuous: true });
  }, [lang]);

  const stop = useCallback(() => {
    try {
      lib?.ExpoSpeechRecognitionModule.stop();
    } catch {
      setListening(false);
    }
  }, []);

  return { listening, text: [finalText, interim].filter(Boolean).join(' '), interim, error, start, stop };
}
