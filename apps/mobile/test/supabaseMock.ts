/**
 * Fake Supabase client for screen tests. Use in a test file:
 *   jest.mock('@/lib/supabase', () => require('../../../test/supabaseMock').supabaseModule);
 * then set results on `mockSupabase.*` (all jest.fn) per test.
 */
type Result = { data: unknown; error: unknown; count?: number | null };

interface TableQuery extends PromiseLike<Result> {
  select: () => TableQuery;
  order: () => TableQuery;
  eq: () => TableQuery;
  is: () => TableQuery;
  gt: () => TableQuery;
  lt: () => TableQuery;
  in: () => TableQuery;
  limit: () => TableQuery;
  insert: () => TableQuery;
  delete: () => TableQuery;
  update: () => TableQuery;
  single: () => TableQuery;
}

function tableQuery(result: () => Result): TableQuery {
  const query: TableQuery = {
    select: () => query,
    order: () => query,
    eq: () => query,
    is: () => query,
    gt: () => query,
    lt: () => query,
    in: () => query,
    limit: () => query,
    insert: () => query,
    delete: () => query,
    update: () => query,
    single: () => query,
    then: (resolve, reject) => Promise.resolve(result()).then(resolve, reject),
  };
  return query;
}

const auth = {
  signInWithPassword: jest.fn(),
  signUp: jest.fn(),
  verifyOtp: jest.fn(),
  resend: jest.fn(),
  resetPasswordForEmail: jest.fn(),
  updateUser: jest.fn(),
  signOut: jest.fn(),
  signInWithIdToken: jest.fn(),
  signInWithOAuth: jest.fn(),
  exchangeCodeForSession: jest.fn(),
  getSession: jest.fn(),
  onAuthStateChange: jest.fn(),
};

/** Rows returned by `from(table)` queries, per table. */
const tables: Record<string, Result> = {};

export const mockSupabase = {
  auth,
  rpc: jest.fn(),
  functions: { invoke: jest.fn() },
  tables,
  from: jest.fn((table: string) => tableQuery(() => tables[table] ?? { data: null, error: null })),
};

export function resetMockSupabase(): void {
  for (const fn of Object.values(auth)) fn.mockReset();
  auth.onAuthStateChange.mockImplementation(() => ({
    data: { subscription: { unsubscribe: jest.fn() } },
  }));
  mockSupabase.rpc.mockReset();
  mockSupabase.functions.invoke.mockReset();
  for (const key of Object.keys(tables)) delete tables[key];
}

class SupabaseNotConfiguredError extends Error {}

export const supabaseModule = {
  isSupabaseConfigured: true,
  AUTH_STORAGE_KEY: 'cq.auth',
  getSupabase: () => mockSupabase,
  SupabaseNotConfiguredError,
};
