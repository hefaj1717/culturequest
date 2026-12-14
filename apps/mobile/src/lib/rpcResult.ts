import type { Json } from '@culturequest/db-types';

/** Our RPCs answer `{ success: true, ... }` or `{ success: false, error: 'reason' }`. */
export interface RpcResult {
  success: boolean;
  error: string | null;
  fields: Record<string, Json | undefined>;
}

export function toRpcResult(data: Json | null): RpcResult {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { success: false, error: 'unexpected_response', fields: {} };
  }
  const error = data.error;
  return {
    success: data.success === true,
    error: typeof error === 'string' ? error : null,
    fields: data,
  };
}
