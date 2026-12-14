// Generated after every migration: supabase gen types typescript --local > src/database.ts
import type { Database } from './database';

export type { Database, Json, Tables, TablesInsert, TablesUpdate, Enums } from './database';

type PublicFunctions = Database['public']['Functions'];

/** One row of a set-returning RPC, e.g. `RpcRow<'get_my_profile'>`. */
export type RpcRow<Name extends keyof PublicFunctions> = PublicFunctions[Name]['Returns'] extends
  (infer Row)[] | null
  ? Row
  : never;

/**
 * Postgres cannot tell the type generator which columns of a function result may be null, so it
 * marks all of them as non-null. List the ones that really can be null (left joins, nullable
 * columns) to get honest types.
 */
export type WithNullable<T, K extends keyof T> = Omit<T, K> & { [P in K]: T[P] | null };
