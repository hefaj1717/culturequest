import { create } from 'zustand';

import { isSupabaseConfigured } from './supabase';

/**
 * Mock data (`features/*\/mock.ts`) is only for "Pomiń logowanie" (dev bypass) and a checkout
 * without `.env`. A signed-in user never sees made-up data: each `api.ts` asks `usesMockData()`
 * and goes to Supabase otherwise, and sections without a backend yet hide for them
 * (`useMockData()`). In mock mode the gallery (Profil → Komponenty) can switch every screen to
 * its empty, error or slow-loading state.
 */
export type MockMode = 'data' | 'empty' | 'error' | 'slow';

interface MockApiState {
  /** True in the dev bypass and without Supabase configured. */
  enabled: boolean;
  mode: MockMode;
  latencyMs: number;
  setMode: (mode: MockMode) => void;
}

const DEFAULT_LATENCY_MS = 400;
const SLOW_LATENCY_MS = 4000;

export const useMockApi = create<MockApiState>((set) => ({
  enabled: !isSupabaseConfigured,
  mode: 'data',
  latencyMs: DEFAULT_LATENCY_MS,
  setMode: (mode) => set({ mode }),
}));

/** For `api.ts`: read mocks instead of Supabase. */
export function usesMockData(): boolean {
  return useMockApi.getState().enabled;
}

/** For screens: show sections that exist only as mocks so far (hidden for real accounts). */
export function useMockData(): boolean {
  return useMockApi((state) => state.enabled);
}

export function setMockDataEnabled(enabled: boolean): void {
  useMockApi.setState({ enabled: enabled || !isSupabaseConfigured });
}

export class MockApiError extends Error {
  constructor() {
    super('Mock API error (switched on in the component gallery)');
    this.name = 'MockApiError';
  }
}

export async function mockResponse<T>(data: T, empty: T): Promise<T> {
  const { mode, latencyMs } = useMockApi.getState();
  const wait = mode === 'slow' ? SLOW_LATENCY_MS : latencyMs;
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  if (mode === 'error') throw new MockApiError();
  return mode === 'empty' ? empty : data;
}
