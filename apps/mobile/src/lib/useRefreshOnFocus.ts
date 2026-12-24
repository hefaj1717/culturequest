import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

/**
 * Refetches when the screen comes back into view (not on its first appearance, the queries
 * fetch then anyway) and when the app returns to the foreground. Stock, cooldowns and tokens
 * change elsewhere: at the counter, on another phone.
 */
export function useRefreshOnFocus(refetchers: (() => unknown)[]) {
  const latest = useRef(refetchers);
  useEffect(() => {
    latest.current = refetchers;
  });
  const refreshAll = useCallback(() => {
    for (const refetch of latest.current) void refetch();
  }, []);

  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      refreshAll();
    }, [refreshAll]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') refreshAll();
    });
    return () => subscription.remove();
  }, [refreshAll]);
}
