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
  maybeSingle: () => TableQuery;
}

function tableQuery(result: () => Result | Promise<Result>): TableQuery {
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
    maybeSingle: () => query,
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

/** Rows returned by `from(table)` queries, per table. A promise that never settles = a hanging request. */
const tables: Record<string, Result | Promise<Result>> = {};

/** `storage.from(bucket)` – one shared fake bucket; set results per test. */
const bucket = { list: jest.fn(), remove: jest.fn(), upload: jest.fn() };

export const mockSupabase = {
  auth,
  bucket,
  storage: { from: jest.fn(() => bucket) },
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
  for (const fn of Object.values(bucket)) fn.mockReset();
  bucket.list.mockResolvedValue({ data: [], error: null });
  bucket.remove.mockResolvedValue({ data: [], error: null });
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
