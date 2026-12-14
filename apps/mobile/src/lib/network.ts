import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

/** Unknown (null) counts as online, so a slow first check never holds requests back. */
export function isOnlineState(
  state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>,
): boolean {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

let started = false;

/**
 * TanStack Query learns about the network from NetInfo: offline, queries and mutations pause
 * (cached data stays on screen) and resume when the phone is back online. Returning to the app
 * counts as focus, so stale screens refresh.
 */
export function startNetworkSync(): void {
  if (started) return;
  started = true;
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => setOnline(isOnlineState(state))),
  );
  AppState.addEventListener('change', (status) => focusManager.setFocused(status === 'active'));
}

export function useIsOnline(): boolean {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
  );
}
