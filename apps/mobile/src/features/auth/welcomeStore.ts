import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface WelcomeState {
  /** The three intro slides were seen or skipped; next launch opens sign-in. */
  seen: boolean;
  markSeen: () => void;
}

/** UI preference, not user data: survives sign-out on purpose. */
export const useWelcomeStore = create<WelcomeState>()(
  persist(
    (set) => ({
      seen: false,
      markSeen: () => set({ seen: true }),
    }),
    { name: 'cq.welcome.v1', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

// Both events: a later rehydrate() flips hasHydrated() back to false until it finishes.
function subscribeToHydration(onChange: () => void): () => void {
  const stopStart = useWelcomeStore.persist.onHydrate(onChange);
  const stopFinish = useWelcomeStore.persist.onFinishHydration(onChange);
  return () => {
    stopStart();
    stopFinish();
  };
}

function getHydrated(): boolean {
  return useWelcomeStore.persist.hasHydrated();
}

/**
 * Whether the saved welcome flag has been read from disk. useSyncExternalStore checks the
 * snapshot again after subscribing, so hydration that ends between render and subscription
 * is not missed (a useState initializer + effect would stay false forever).
 */
export function useWelcomeHydrated(): boolean {
  return useSyncExternalStore(subscribeToHydration, getHydrated, getHydrated);
}
