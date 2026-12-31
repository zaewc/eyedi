import AsyncStorage from '@react-native-async-storage/async-storage';
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, randomBytes } from '@noble/hashes/utils.js';
import * as webCrypto from '@noble/hashes/webcrypto.js';

// Local demo lock only. Never write the PIN itself to browser storage.
const KEY_PIN = 'mobileid.pin.web.v1';

async function readVerifier() {
  const saved = await AsyncStorage.getItem(KEY_PIN);
  if (!saved || !/^[a-f0-9]{32}:[a-f0-9]{64}$/.test(saved)) return null;
  const [salt, digest] = saved.split(':');
  return { salt, digest };
}

async function derive(pin: string, salt: string) {
  // A phone opening the dev server over LAN HTTP may not have SubtleCrypto.
  const options = { c: 600_000, dkLen: 32 };
  const bytes = crypto.subtle
    ? await webCrypto.pbkdf2(webCrypto.sha256, pin, salt, options)
    : await pbkdf2Async(sha256, pin, salt, options);
  return bytesToHex(bytes);
}

export async function hasPin() {
  return !!(await readVerifier());
}

export async function savePin(pin: string) {
  const salt = bytesToHex(randomBytes(16));
  await AsyncStorage.setItem(KEY_PIN, `${salt}:${await derive(pin, salt)}`);
}

export async function matchesPin(pin: string) {
  const saved = await readVerifier();
  return !!saved && (await derive(pin, saved.salt)) === saved.digest;
}

export async function clearPin() {
  await AsyncStorage.removeItem(KEY_PIN);
}
