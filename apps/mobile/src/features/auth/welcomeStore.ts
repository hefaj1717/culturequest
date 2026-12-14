import AsyncStorage from '@react-native-async-storage/async-storage';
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
