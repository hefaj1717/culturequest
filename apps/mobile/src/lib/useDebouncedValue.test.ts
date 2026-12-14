import { act, renderHook } from '@testing-library/react-native';

import { useDebouncedValue } from './useDebouncedValue';

jest.useFakeTimers();

describe('useDebouncedValue', () => {
  it('passes the value on only after it stops changing', async () => {
    const { result, rerender } = await renderHook(
      ({ value }: { value: string }) => useDebouncedValue(value, 300),
      { initialProps: { value: 'k' } },
    );
    await rerender({ value: 'ka' });
    await act(() => jest.advanceTimersByTime(200));
    await rerender({ value: 'kap' });
    await act(() => jest.advanceTimersByTime(200));
    expect(result.current).toBe('k');
    await act(() => jest.advanceTimersByTime(100));
    expect(result.current).toBe('kap');
  });
});
