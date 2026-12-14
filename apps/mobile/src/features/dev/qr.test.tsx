import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '../../../test/renderWithProviders';
import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { useCheckInDevLog } from '../check-in/devLog';
import { fetchQrPayload, QrPayloadError, toEventTarget, toVenueTarget } from './api';
import { msUntilRefresh } from './hooks';
import { QrTestScreen } from './QrTestScreen';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
jest.mock('react-native-qrcode-svg', () => {
  const { Text } = jest.requireActual('react-native');
  return function MockQRCode({ value }: { value: string }) {
    return <Text testID="qr">{value}</Text>;
  };
});

const ORG = '30000000-0000-4000-8000-000000000001';
const EVENT = {
  id: 'e1',
  title: 'Test w terenie: CSK',
  starts_at: '2026-12-14T17:00:00Z',
  ends_at: '2026-12-14T20:00:00Z',
  venue: { name: 'Centrum Spotkania Kultur' },
};

function signIn(roles: string[], orgs: string[]) {
  mockSupabase.auth.getSession.mockResolvedValue({
    data: { session: { user: { id: 'u1' } } },
    error: null,
  });
  mockSupabase.tables.user_roles = { data: roles.map((role) => ({ role })), error: null };
  mockSupabase.tables.organization_members = {
    data: orgs.map((organization_id) => ({ organization_id })),
    error: null,
  };
}

beforeEach(() => {
  resetMockSupabase();
  useCheckInDevLog.getState().clear();
});

describe('dev QR mapping', () => {
  it('maps events and venues to targets', () => {
    expect(toEventTarget(EVENT)).toEqual({
      kind: 'event',
      id: 'e1',
      title: 'Test w terenie: CSK',
      venueName: 'Centrum Spotkania Kultur',
      startsAt: EVENT.starts_at,
      endsAt: EVENT.ends_at,
    });
    expect(toVenueTarget({ id: 'v1', name: 'Zamek Lubelski', short_name: 'Zamek' })).toMatchObject({
      kind: 'venue',
      title: 'Zamek Lubelski',
      startsAt: null,
    });
  });

  it('refetches just after the window turns', () => {
    const now = Date.parse('2026-12-14T18:00:10Z');
    expect(msUntilRefresh({ payload: 'x', refreshAt: '2026-12-14T18:00:30Z' }, now)).toBe(20_300);
    expect(msUntilRefresh({ payload: 'x', refreshAt: '2026-12-14T18:00:00Z' }, now)).toBe(300);
  });

  it('reports a refused code with the server reason', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: { success: false, error: 'not_allowed' },
      error: null,
    });
    await expect(fetchQrPayload({ kind: 'event', id: 'e1' })).rejects.toEqual(
      new QrPayloadError('not_allowed'),
    );
    expect(mockSupabase.rpc).toHaveBeenCalledWith('get_event_qr_payload', { p_event_id: 'e1' });
  });
});

describe('QrTestScreen', () => {
  it('tells a student whose account shows codes, and still shows the attempt log', async () => {
    signIn(['student'], []);
    useCheckInDevLog.getState().record({
      at: '2026-12-14T18:00:00.000Z',
      target: { kind: 'event', id: 'e1' },
      result: 'too_far',
      distanceM: 412,
      accuracyM: 18.4,
    });
    await renderWithProviders(<QrTestScreen />);

    expect(await screen.findByText(/organizer@culturequest\.test/)).toBeOnTheScreen();
    expect(screen.getByText(/too_far/)).toBeOnTheScreen();
    expect(screen.getByText('odległość 412 m · dokładność GPS 18 m · event')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Udostępnij dziennik' })).toBeOnTheScreen();
  });

  it('lets an organizer pick an event and shows its rotating code', async () => {
    signIn(['student', 'organizer'], [ORG]);
    mockSupabase.tables.events = { data: [EVENT], error: null };
    mockSupabase.tables.venues = { data: [], error: null };
    mockSupabase.rpc.mockResolvedValue({
      data: { success: true, payload: 'cq1.e.payload', refresh_at: '2099-01-01T00:00:00Z' },
      error: null,
    });
    await renderWithProviders(<QrTestScreen />);

    await fireEvent.press(await screen.findByText('Test w terenie: CSK'));
    expect(await screen.findByTestId('qr')).toHaveTextContent('cq1.e.payload');
    expect(screen.getByRole('button', { name: 'Wybierz inne' })).toBeOnTheScreen();
  });

  it('suggests the test data script when there is nothing to show', async () => {
    signIn(['organizer'], [ORG]);
    mockSupabase.tables.events = { data: [], error: null };
    mockSupabase.tables.venues = { data: [], error: null };
    await renderWithProviders(<QrTestScreen />);
    expect(await screen.findByText(/field_test_event\.sql/)).toBeOnTheScreen();
  });
});
