import AsyncStorage from '@react-native-async-storage/async-storage';
import * as aesjs from 'aes-js';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

/**
 * Encrypted storage for the Supabase session (LargeSecureStore pattern from the Supabase docs).
 *
 * The session is larger than the ~2 KB SecureStore allows, so it is encrypted with AES-256-CTR and
 * the ciphertext goes to AsyncStorage, while the key lives in the OS keychain / keystore
 * (expo-secure-store). Every write uses a fresh key. Without the key the ciphertext is useless,
 * so a copy of AsyncStorage (backup, rooted phone) does not leak the refresh token.
 */

const KEY_BYTES = 32;
// Fixed counter is safe here: every key encrypts exactly one value.
const COUNTER_START = 1;

function secureKeyName(key: string): string {
  // SecureStore accepts only [A-Za-z0-9._-]; Supabase keys already fit, this is a guard.
  return `${key.replace(/[^A-Za-z0-9._-]/g, '_')}.key`;
}

function encrypt(value: string): { keyHex: string; cipherHex: string } {
  const key = Crypto.getRandomBytes(KEY_BYTES);
  const cipher = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(COUNTER_START));
  const encrypted = cipher.encrypt(aesjs.utils.utf8.toBytes(value));
  return {
    keyHex: aesjs.utils.hex.fromBytes(key),
    cipherHex: aesjs.utils.hex.fromBytes(encrypted),
  };
}

function decrypt(keyHex: string, cipherHex: string): string {
  const cipher = new aesjs.ModeOfOperation.ctr(
    aesjs.utils.hex.toBytes(keyHex),
    new aesjs.Counter(COUNTER_START),
  );
  return aesjs.utils.utf8.fromBytes(cipher.decrypt(aesjs.utils.hex.toBytes(cipherHex)));
}

function isJson(value: string): boolean {
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

export const largeSecureStore = {
  async getItem(key: string): Promise<string | null> {
    const cipherHex = await AsyncStorage.getItem(key);
    if (cipherHex === null) return null;
    const keyHex = await SecureStore.getItemAsync(secureKeyName(key));
    if (keyHex === null) {
      // Keychain wiped (e.g. app reinstalled on iOS) – the ciphertext can never be read again.
      await AsyncStorage.removeItem(key);
      return null;
    }
    let value: string;
    try {
      value = decrypt(keyHex, cipherHex);
    } catch {
      value = '';
    }
    // CTR has no integrity check: a mismatched key yields garbage, never valid JSON.
    if (!isJson(value)) {
      await largeSecureStore.removeItem(key);
      return null;
    }
    return value;
  },

  async setItem(key: string, value: string): Promise<void> {
    const { keyHex, cipherHex } = encrypt(value);
    await SecureStore.setItemAsync(secureKeyName(key), keyHex);
    await AsyncStorage.setItem(key, cipherHex);
  },

  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
    await SecureStore.deleteItemAsync(secureKeyName(key));
  },
};
