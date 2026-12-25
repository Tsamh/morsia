import { isNewer, parseRelease } from './update';

const release = {
  tag_name: 'v1.0.0-b12',
  assets: [
    { name: 'notes.txt', browser_download_url: 'https://x/notes.txt' },
    { name: 'morsia-v1.0.0-b12.apk', browser_download_url: 'https://x/morsia.apk' },
  ],
};

test('lit le numero de build et le lien de l APK', () => {
  expect(parseRelease(release)).toEqual({ build: 12, tag: 'v1.0.0-b12', apkUrl: 'https://x/morsia.apk' });
});

test('ignore une Release sans APK ou avec un tag inattendu', () => {
  expect(parseRelease({ ...release, assets: [] })).toBeNull();
  expect(parseRelease({ ...release, tag_name: 'v1.0.0' })).toBeNull();
});

test('propose la mise a jour seulement si le build est plus recent', () => {
  const u = parseRelease(release);
  expect(isNewer(u, 11)).toBe(true);
  expect(isNewer(u, 12)).toBe(false);
  expect(isNewer(u, Number.NaN)).toBe(false);
});
