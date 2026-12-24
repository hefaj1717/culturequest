import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';

import { useWelcomeHydrated, useWelcomeStore } from './welcomeStore';

const { persist } = useWelcomeStore;
const realHasHydrated = persist.hasHydrated;

afterEach(() => {
  persist.hasHydrated = realHasHydrated;
  jest.restoreAllMocks();
});

describe('useWelcomeHydrated', () => {
  it('is true once the saved flag has been read', async () => {
    await act(() => persist.rehydrate());
    const { result } = await renderHook(() => useWelcomeHydrated());

    expect(result.current).toBe(true);
  });

  it('follows a hydration that starts and ends while mounted', async () => {
    let finishRead: (value: string | null) => void = () => undefined;
    jest.spyOn(AsyncStorage, 'getItem').mockImplementation(
      () =>
        new Promise((resolve) => {
          finishRead = resolve;
        }),
    );
    const { result } = await renderHook(() => useWelcomeHydrated());

    let hydration: Promise<void> = Promise.resolve();
    await act(async () => {
      hydration = persist.rehydrate() ?? Promise.resolve();
    });
    expect(result.current).toBe(false);

    await act(async () => {
      finishRead(JSON.stringify({ state: { seen: true }, version: 0 }));
      await hydration;
    });
    expect(result.current).toBe(true);
  });

  it('does not miss a hydration that ends between render and subscription', async () => {
    // First read (render) sees "not yet"; hydration then finishes without any event reaching us.
    let reads = 0;
    persist.hasHydrated = () => reads++ > 0;
    const { result } = await renderHook(() => useWelcomeHydrated());

    expect(result.current).toBe(true);
  });
});
