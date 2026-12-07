import { create } from 'zustand';

/**
 * Until stage 2 the features read test data from `features/*\/mock.ts`. Each `api.ts` goes
 * through `mockResponse`, so the gallery (Profil → Komponenty) can switch every screen to its
 * empty, error or slow-loading state. Replacing a mock with Supabase touches only `api.ts`.
 */
export type MockMode = 'data' | 'empty' | 'error' | 'slow';

interface MockApiState {
  mode: MockMode;
  latencyMs: number;
  setMode: (mode: MockMode) => void;
}

const DEFAULT_LATENCY_MS = 400;
const SLOW_LATENCY_MS = 4000;

export const useMockApi = create<MockApiState>((set) => ({
  mode: 'data',
  latencyMs: DEFAULT_LATENCY_MS,
  setMode: (mode) => set({ mode }),
}));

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
