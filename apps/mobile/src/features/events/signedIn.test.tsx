import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { DiscoverScreen } from './DiscoverScreen';
import { EventDetailsScreen } from './EventDetailsScreen';
import { buildMockEventRows } from './mock';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn(), back: jest.fn(), canGoBack: () => true },
}));

const rows = buildMockEventRows(new Date());
const spacer = rows.find((row) => row.id === 'event-spacer-teatr-nn');
if (!spacer) throw new Error('mock event missing');

beforeEach(() => {
  resetMockSupabase();
  mockSupabase.auth.getSession.mockResolvedValue({
    data: { session: { user: { id: 'user-1' } } },
    error: null,
  });
  mockSupabase.rpc.mockImplementation((name: string) => {
    if (name === 'search_events') return Promise.resolve({ data: rows, error: null });
    if (name === 'get_event') {
      return Promise.resolve({ data: [{ ...spacer, has_checked_in: false }], error: null });
    }
    return Promise.resolve({ data: null, error: new Error(`unexpected rpc ${name}`) });
  });
});

function searchCalls(): Record<string, unknown>[] {
  return mockSupabase.rpc.mock.calls
    .filter(([name]) => name === 'search_events')
    .map(([, args]) => args as Record<string, unknown>);
}

describe('signed-in account', () => {
  it('Odkrywaj searches on the server, once the typing stops', async () => {
    await renderWithProviders(<DiscoverScreen />);
    await screen.findByText('Studencki stand-up');
    expect(searchCalls()[0]).toMatchObject({ p_query: '', p_limit: 20, p_free_only: false });

    const field = screen.getByLabelText('Wydarzenia, miejsca, organizatorzy');
    await fireEvent.changeText(field, 'k');
    await fireEvent.changeText(field, 'kaplicy');
    await fireEvent.press(screen.getByRole('button', { name: 'Za darmo' }));

    await waitFor(() =>
      expect(searchCalls().at(-1)).toMatchObject({ p_query: 'kaplicy', p_free_only: true }),
    );
    // "k" alone was never sent: the debounce waited for the whole word.
    expect(searchCalls().some((args) => args.p_query === 'k')).toBe(false);
  });

  it('"Wybieram się" rolls back and says so when saving fails', async () => {
    mockSupabase.tables.event_rsvps = {
      data: null,
      error: { code: '42501', message: 'new row violates row-level security policy' },
    };
    await renderWithProviders(<EventDetailsScreen eventId={spacer.id} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Wybieram się' }));

    expect(
      await screen.findByText('Nie udało się zapisać. Spróbuj jeszcze raz.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Wybieram się' })).toBeOnTheScreen();
    expect(screen.getByText('18 osób się wybiera')).toBeOnTheScreen();
    expect(mockSupabase.from).toHaveBeenCalledWith('event_rsvps');
  });
});
