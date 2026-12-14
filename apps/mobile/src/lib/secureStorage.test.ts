import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import { largeSecureStore } from './secureStorage';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn((key: string) => Promise.resolve(store.get(key) ?? null)),
    setItemAsync: jest.fn((key: string, value: string) => {
      store.set(key, value);
      return Promise.resolve();
    }),
    deleteItemAsync: jest.fn((key: string) => {
      store.delete(key);
      return Promise.resolve();
    }),
  };
});

const SESSION = JSON.stringify({
  access_token: 'a'.repeat(1200),
  refresh_token: 'r',
  user: { email: 'ola@umcs.pl' },
});

describe('largeSecureStore', () => {
  beforeEach(async () => {
    await largeSecureStore.removeItem('cq.auth');
  });

  it('round-trips a session larger than SecureStore allows', async () => {
    await largeSecureStore.setItem('cq.auth', SESSION);

    expect(await largeSecureStore.getItem('cq.auth')).toBe(SESSION);
  });

  it('keeps only ciphertext in AsyncStorage and only the key in SecureStore', async () => {
    await largeSecureStore.setItem('cq.auth', SESSION);

    const onDisk = await AsyncStorage.getItem('cq.auth');
    expect(onDisk).not.toContain('refresh_token');
    expect(onDisk).toMatch(/^[0-9a-f]+$/);
    const key = await SecureStore.getItemAsync('cq.auth.key');
    expect(key).toMatch(/^[0-9a-f]{64}$/);
  });

  it('uses a new key for every write', async () => {
    await largeSecureStore.setItem('cq.auth', SESSION);
    const first = await SecureStore.getItemAsync('cq.auth.key');
    await largeSecureStore.setItem('cq.auth', SESSION);

    expect(await SecureStore.getItemAsync('cq.auth.key')).not.toBe(first);
  });

  it('returns null and drops the ciphertext when the key is gone', async () => {
    await largeSecureStore.setItem('cq.auth', SESSION);
    await SecureStore.deleteItemAsync('cq.auth.key');

    expect(await largeSecureStore.getItem('cq.auth')).toBeNull();
    expect(await AsyncStorage.getItem('cq.auth')).toBeNull();
  });

  it('returns null for ciphertext that does not match the key', async () => {
    await largeSecureStore.setItem('cq.auth', SESSION);
    await AsyncStorage.setItem('cq.auth', 'deadbeef');

    expect(await largeSecureStore.getItem('cq.auth')).toBeNull();
    expect(await SecureStore.getItemAsync('cq.auth.key')).toBeNull();
  });

  it('returns null when nothing is saved', async () => {
    expect(await largeSecureStore.getItem('cq.auth')).toBeNull();
  });
});
