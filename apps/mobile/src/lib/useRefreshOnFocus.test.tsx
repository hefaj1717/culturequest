import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { useRefreshOnFocus } from './useRefreshOnFocus';

let focusEffect: (() => void) | null = null;
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) => {
    focusEffect = effect;
  },
}));

describe('useRefreshOnFocus', () => {
  it('skips the first focus, then refetches on every return to the screen and to the app', async () => {
    let appStateListener: ((status: AppStateStatus) => void) | null = null;
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
      appStateListener = listener;
      return { remove };
    });
    const refetchA = jest.fn();
    const refetchB = jest.fn();
    const hook = await renderHook(() => useRefreshOnFocus([refetchA, refetchB]));

    await act(() => focusEffect?.());
    expect(refetchA).not.toHaveBeenCalled();

    await act(() => focusEffect?.());
    expect(refetchA).toHaveBeenCalledTimes(1);
    expect(refetchB).toHaveBeenCalledTimes(1);

    await act(() => appStateListener?.('background'));
    await act(() => appStateListener?.('active'));
    expect(refetchA).toHaveBeenCalledTimes(2);

    await hook.unmount();
    expect(remove).toHaveBeenCalled();
  });
});
