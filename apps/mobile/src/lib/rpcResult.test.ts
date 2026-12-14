import { toRpcResult } from './rpcResult';

describe('toRpcResult', () => {
  it('reads success and extra fields', () => {
    expect(toRpcResult({ success: true, status: 'verified' })).toEqual({
      success: true,
      error: null,
      fields: { success: true, status: 'verified' },
    });
  });

  it('reads the refusal reason', () => {
    expect(toRpcResult({ success: false, error: 'email_taken' }).error).toBe('email_taken');
  });

  it('treats anything else as an unexpected response', () => {
    for (const data of [null, 'ok', 1, [1]]) {
      expect(toRpcResult(data)).toMatchObject({ success: false, error: 'unexpected_response' });
    }
  });
});
