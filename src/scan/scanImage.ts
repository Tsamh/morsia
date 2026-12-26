// Camera ou galerie, puis lecture du morse sur l image, sur l appareil.
// L image est reduite, recompressee en JPEG puis decodee en pixels en
// TypeScript (jpeg-js) : le meme chemin marche sur Android, iOS et web.
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { decode as decodeJpeg } from 'jpeg-js';

import { decodeMorseImage, rgbaToGray, ScanResult } from './detector';

const MAX_SIDE = 720; // assez pour lire, assez petit pour rester rapide

export type ScanOutcome = { uri: string; result: ScanResult } | { error: 'permission' } | null;

export async function pickAndScan(source: 'camera' | 'gallery'): Promise<ScanOutcome> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  let picked: ImagePicker.ImagePickerResult;
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return { error: 'permission' };
    picked = await ImagePicker.launchCameraAsync(options);
  } else {
    picked = await ImagePicker.launchImageLibraryAsync(options);
  }
  const asset = picked.canceled ? null : picked.assets[0];
  if (!asset) return null;
  return { uri: asset.uri, result: await scanUri(asset.uri, asset.width, asset.height) };
}

export async function scanUri(uri: string, width: number, height: number): Promise<ScanResult> {
  const ctx = ImageManipulator.manipulate(uri);
  const big = Math.max(width, height);
  if (big > MAX_SIDE) {
    ctx.resize(width >= height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const image = await ctx.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.92, base64: true });
  const jpeg = decodeJpeg(base64ToBytes(saved.base64 ?? ''), { useTArray: true, formatAsRGBA: true });
  const gray = rgbaToGray(jpeg.data, jpeg.width, jpeg.height);
  return decodeMorseImage(gray, jpeg.width, jpeg.height);
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const LOOKUP = new Uint8Array(128);
for (let i = 0; i < ALPHABET.length; i++) LOOKUP[ALPHABET.charCodeAt(i)] = i;

// Decodeur base64 maison : atob n existe pas partout et renvoie une chaine.
export function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/^data:[^,]*,/, '').replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const n =
      (LOOKUP[clean.charCodeAt(i)] << 18) |
      (LOOKUP[clean.charCodeAt(i + 1)] << 12) |
      (LOOKUP[clean.charCodeAt(i + 2)] << 6) |
      LOOKUP[clean.charCodeAt(i + 3)];
    out[o++] = (n >> 16) & 255;
    if (i + 2 < clean.length) out[o++] = (n >> 8) & 255;
    if (i + 3 < clean.length) out[o++] = n & 255;
  }
  return out.subarray(0, o);
}
