import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { profileKeys } from '@/features/profile/hooks';

import {
  cancelRedemption,
  fetchRedemptionStatus,
  fetchRewards,
  startRedemption,
  type RedeemError,
} from './api';
import { nextCodeExpiry } from './logic';
import type { RedemptionCode, Reward } from './types';

// Not on the persisted list (lib/queryPersistence.ts): the root `rewards` is never written to
// disk, and the code keys also carry the `redemption` segment that the filter always refuses.
export const rewardKeys = {
  all: ['rewards'] as const,
  list: () => [...rewardKeys.all, 'list'] as const,
  /** The running code of one reward. Memory only, removed when the code screen closes. */
  code: (rewardId: string) => [...rewardKeys.all, 'redemption', 'code', rewardId] as const,
  status: (redemptionId: string) =>
    [...rewardKeys.all, 'redemption', 'status', redemptionId] as const,
};

export function useRewards() {
  return useQuery({ queryKey: rewardKeys.list(), queryFn: fetchRewards });
}

/** One reward from the same list query (opening details from the profile is instant). */
export function useReward(id: string) {
  return useQuery({
    queryKey: rewardKeys.list(),
    queryFn: fetchRewards,
    select: (rewards: Reward[]) => rewards.find((reward) => reward.id === id) ?? null,
  });
}

/** Rewards and tokens change together (a code holds tokens, a confirmation spends them). */
export function useRefreshRewardsAndTokens() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: rewardKeys.list() }),
      queryClient.invalidateQueries({ queryKey: profileKeys.me() }),
    ]);
}

/** Refreshes the list the moment the user's earliest code runs out ("Masz aktywny kod" goes). */
export function useRefreshAtCodeExpiry(rewards: Reward[] | undefined) {
  const refresh = useRefreshRewardsAndTokens();
  const latestRefresh = useRef(refresh);
  useEffect(() => {
    latestRefresh.current = refresh;
  });
  const expiry = rewards ? nextCodeExpiry(rewards, new Date()) : null;
  useEffect(() => {
    if (expiry === null) return;
    const timer = setTimeout(
      () => void latestRefresh.current(),
      Math.max(0, expiry - Date.now()) + 1000,
    );
    return () => clearTimeout(timer);
  }, [expiry]);
}

export interface ActiveCode {
  code: RedemptionCode;
  /** Phone clock when the answer arrived, for the server clock offset. */
  receivedAtMs: number;
}

async function startAndStamp(rewardId: string): Promise<ActiveCode> {
  const code = await startRedemption(rewardId);
  return { code, receivedAtMs: Date.now() };
}

/**
 * "Odbierz" / "Pokaż kod" / "Wygeneruj nowy". `start()` sends one request at a time: a second tap
 * while the first is running is ignored (a ref, so even two taps before the next render count as
 * one), and the button shows it is busy. Runs offline too and then fails at once with reason
 * `network` instead of waiting paused. Refreshes rewards and tokens either way.
 */
export function useStartRedemption(rewardId: string) {
  const queryClient = useQueryClient();
  const refresh = useRefreshRewardsAndTokens();
  const inFlight = useRef(false);
  const mutation = useMutation<ActiveCode, RedeemError>({
    networkMode: 'always',
    mutationFn: () => startAndStamp(rewardId),
    onSuccess: (active) => {
      queryClient.setQueryData(rewardKeys.code(rewardId), active);
      void refresh();
    },
    onError: () => void refresh(),
    onSettled: () => {
      inFlight.current = false;
    },
  });
  const start = (onStarted?: () => void) => {
    if (inFlight.current) return;
    inFlight.current = true;
    mutation.mutate(undefined, { onSuccess: () => onStarted?.() });
  };
  return { ...mutation, start };
}

/**
 * The code shown on the code screen. Normally put in place by `useStartRedemption`; opened
 * directly (no code in memory) it asks once, which returns the running code if there is one.
 */
export function useActiveCode(rewardId: string) {
  return useQuery<ActiveCode, RedeemError>({
    queryKey: rewardKeys.code(rewardId),
    queryFn: () => startAndStamp(rewardId),
    networkMode: 'always',
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export const REDEMPTION_POLL_MS = 3000;

/**
 * Asks every 3 s whether the barista confirmed. Only while the code screen is mounted (it is the
 * only observer) and the app is in the foreground (`refetchIntervalInBackground: false` with the
 * AppState focus wiring in lib/network.ts); back in the app it asks at once. Stops when final.
 */
export function useRedemptionStatus(redemptionId: string) {
  return useQuery({
    queryKey: rewardKeys.status(redemptionId),
    queryFn: () => fetchRedemptionStatus(redemptionId),
    refetchInterval: (query) =>
      query.state.data && query.state.data.status !== 'pending' ? false : REDEMPTION_POLL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: 'always',
    staleTime: 0,
    retry: false,
  });
}

export function useCancelRedemption() {
  const refresh = useRefreshRewardsAndTokens();
  return useMutation<Awaited<ReturnType<typeof cancelRedemption>>, RedeemError, string>({
    networkMode: 'always',
    mutationFn: cancelRedemption,
    onSettled: () => void refresh(),
  });
}

/** Forgets the code and its status when the code screen closes (the hold itself stays). */
export function useForgetCodeOnClose(rewardId: string) {
  const queryClient = useQueryClient();
  useEffect(
    () => () => {
      queryClient.removeQueries({ queryKey: rewardKeys.code(rewardId) });
      queryClient.removeQueries({ queryKey: [...rewardKeys.all, 'redemption', 'status'] });
    },
    [queryClient, rewardId],
  );
}
