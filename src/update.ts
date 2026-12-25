// Mise a jour automatique sur Android : a chaque modification poussee sur
// GitHub, la CI publie un APK dans une Release dont le tag porte le numero de
// build (v1.0.0-b12). L app compare ce numero au sien et propose l installation.
import * as Application from 'expo-application';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

export const REPO = 'Tsamh/morsia';
const LATEST_URL = `https://api.github.com/repos/${REPO}/releases/latest`;

export type Update = { build: number; tag: string; apkUrl: string };

type Release = { tag_name?: string; assets?: { name?: string; browser_download_url?: string }[] };

// Logique pure, testee : extrait le numero de build et le lien de l APK.
export function parseRelease(release: Release): Update | null {
  const match = /-b(\d+)$/.exec(release.tag_name ?? '');
  const apk = release.assets?.find((a) => a.name?.endsWith('.apk'));
  if (!match || !apk?.browser_download_url) return null;
  return { build: Number(match[1]), tag: release.tag_name!, apkUrl: apk.browser_download_url };
}

export function isNewer(update: Update | null, installed: number): update is Update {
  return !!update && Number.isFinite(installed) && update.build > installed;
}

// Verifie au lancement puis a chaque retour dans l app.
export function useUpdate() {
  const [update, setUpdate] = useState<Update | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'android') return; // le web est toujours a jour
    const installed = Number(Application.nativeBuildVersion);
    let cancelled = false;

    const check = async () => {
      try {
        const res = await fetch(LATEST_URL, { headers: { Accept: 'application/vnd.github+json' } });
        if (!res.ok) return;
        const found = parseRelease(await res.json());
        if (!cancelled && isNewer(found, installed)) setUpdate(found);
      } catch {
        // Hors ligne : on reessaiera au prochain retour dans l app.
      }
    };

    void check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && void check());
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  return { update, dismiss: () => setUpdate(null) };
}
