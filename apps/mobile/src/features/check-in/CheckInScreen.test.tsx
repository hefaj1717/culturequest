import { act, fireEvent, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { renderWithProviders } from '../../../test/renderWithProviders';
import { mockSupabase, resetMockSupabase } from '../../../test/supabaseMock';
import { CheckInScreen } from './CheckInScreen';
import * as location from './location';
import type { LocationAccess, LocationFix } from './locationLogic';

jest.mock('@/lib/supabase', () => jest.requireActual('../../../test/supabaseMock').supabaseModule);
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
}));
jest.mock('./location', () => ({
  getLocationAccess: jest.fn(),
  requestLocationAccess: jest.fn(),
  locationServicesEnabled: jest.fn(),
  watchLocation: jest.fn(),
}));

interface ScanEvent {
  data: string;
}
const mockCamera: {
  granted: boolean;
  canAskAgain: boolean;
  onBarcodeScanned: ((event: ScanEvent) => void) | undefined;
} = { granted: true, canAskAgain: true, onBarcodeScanned: undefined };

jest.mock('expo-camera', () => ({
  useCameraPermissions: () => [
    {
      granted: mockCamera.granted,
      canAskAgain: mockCamera.canAskAgain,
      status: mockCamera.granted ? 'granted' : 'denied',
    },
    jest.fn(),
  ],
  CameraView: (props: { onBarcodeScanned?: (event: ScanEvent) => void }) => {
    mockCamera.onBarcodeScanned = props.onBarcodeScanned;
    return null;
  },
}));

const mocked = jest.mocked(location);
const EVENT_ID = '3f2b8c1e-9a4d-4e6f-8b21-5c7d9e0a1b2c';
const OTHER_ID = '9b8a7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const code = (id: string) => `cq1.e.${id}.59466012.0123456789abcdef0123456789abcdef`;

let emitFix: (fix: LocationFix) => void = () => undefined;

function setLocation(access: LocationAccess, servicesOn = true) {
  mocked.locationServicesEnabled.mockResolvedValue(servicesOn);
  mocked.getLocationAccess.mockResolvedValue(access);
}

function success(overrides: Record<string, unknown> = {}) {
  return {
    data: {
      success: true,
      check_in_id: 'c1',
      xp_earned: 50,
      tokens_earned: 5,
      distance_m: 40,
      completed_quests: [],
      total_xp: 120,
      tokens: 5,
      event_title: 'Koncert w CSK',
      venue_id: 'v1',
      venue_name: 'Centrum Spotkań Kultur',
      venue_short_name: 'CSK',
      level: 2,
      previous_level: 1,
      ...overrides,
    },
    error: null,
  };
}

async function scan(data: string) {
  await act(async () => mockCamera.onBarcodeScanned?.({ data }));
}

beforeEach(() => {
  jest.clearAllMocks();
  resetMockSupabase();
  mockCamera.granted = true;
  mockCamera.canAskAgain = true;
  mockCamera.onBarcodeScanned = undefined;
  setLocation('granted');
  mocked.requestLocationAccess.mockResolvedValue('granted');
  mocked.watchLocation.mockImplementation((onFix) => {
    emitFix = onFix;
    return Promise.resolve(() => undefined);
  });
});

describe('CheckInScreen – location', () => {
  it('explains first, then shows the system prompt and opens the scanner', async () => {
    setLocation('undetermined');
    await renderWithProviders(<CheckInScreen openedFromEventId={null} />);
    expect(await screen.findByText(/Zapisujemy tylko odległość/)).toBeOnTheScreen();
    expect(mocked.requestLocationAccess).not.toHaveBeenCalled();

    mocked.getLocationAccess.mockResolvedValue('granted');
    await fireEvent.press(screen.getByRole('button', { name: 'Dalej' }));

    expect(mocked.requestLocationAccess).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Zeskanuj kod przy wejściu')).toBeOnTheScreen();
  });

  it('sends a blocked permission to the settings', async () => {
    setLocation('blocked');
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await renderWithProviders(<CheckInScreen openedFromEventId={null} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Otwórz ustawienia' }));
    expect(openSettings).toHaveBeenCalled();
    expect(mocked.requestLocationAccess).not.toHaveBeenCalled();
  });

  it('asks for precise location when only the approximate one is allowed', async () => {
    setLocation('approximate');
    await renderWithProviders(<CheckInScreen openedFromEventId={null} />);
    expect(await screen.findByText('Potrzebujemy dokładnej lokalizacji')).toBeOnTheScreen();
  });

  it('says when location services are off', async () => {
    setLocation('granted', false);
    await renderWithProviders(<CheckInScreen openedFromEventId={null} />);
    expect(
      await screen.findByText(/Usługi lokalizacji w telefonie są wyłączone/),
    ).toBeOnTheScreen();
  });
});

describe('CheckInScreen – scanner', () => {
  it('asks for the camera when it is not allowed', async () => {
    mockCamera.granted = false;
    await renderWithProviders(<CheckInScreen openedFromEventId={null} />);
    expect(await screen.findByText('Potrzebujemy aparatu')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pozwól na aparat' })).toBeOnTheScreen();
  });

  it('says so for a code that is not ours and keeps scanning', async () => {
    await renderWithProviders(<CheckInScreen openedFromEventId={null} />);
    await screen.findByText('Zeskanuj kod przy wejściu');
    await scan('https://teatrnn.pl');
    expect(screen.getByText(/To nie jest kod CultureQuest/)).toBeOnTheScreen();
    expect(mockSupabase.rpc).not.toHaveBeenCalled();
  });

  it('recognises a reward code and says where it belongs', async () => {
    await renderWithProviders(<CheckInScreen openedFromEventId={null} />);
    await screen.findByText('Zeskanuj kod przy wejściu');
    await scan('cqr1.123456');
    expect(
      screen.getByText('To kod odbioru nagrody. Pokazujesz go przy kasie, nie skanujesz.'),
    ).toBeOnTheScreen();
    expect(mockSupabase.rpc).not.toHaveBeenCalled();
  });

  it('checks in with the scanned code and the GPS reading', async () => {
    mockSupabase.rpc.mockResolvedValue(success());
    await renderWithProviders(<CheckInScreen openedFromEventId={EVENT_ID} />);
    await screen.findByText('Zeskanuj kod przy wejściu');
    await act(() =>
      emitFix({ latitude: 51.247, longitude: 22.5487, accuracy: 9, timestamp: Date.now() }),
    );
    await scan(code(EVENT_ID));

    expect(await screen.findByText('Jesteś na miejscu')).toBeOnTheScreen();
    expect(mockSupabase.rpc).toHaveBeenCalledWith('check_in', {
      p_event_id: EVENT_ID,
      p_qr_payload: code(EVENT_ID),
      p_lat: 51.247,
      p_lng: 22.5487,
      p_accuracy: 9,
    });
    expect(screen.getByText('+50 XP · +5 żetonów')).toBeOnTheScreen();
    expect(screen.getByText('Check-in zapisany: Koncert w CSK.')).toBeOnTheScreen();
    expect(screen.getByText('Nowy poziom: Bywalec')).toBeOnTheScreen();
  });

  it('sends one check-in when the camera reports the same code twice in a row', async () => {
    // The real failure: the second call answered "already checked in" and replaced the success.
    mockSupabase.rpc.mockResolvedValueOnce(success()).mockResolvedValueOnce({
      data: { success: false, error: 'already_checked_in' },
      error: null,
    });
    await renderWithProviders(<CheckInScreen openedFromEventId={EVENT_ID} />);
    await screen.findByText('Zeskanuj kod przy wejściu');
    await act(() =>
      emitFix({ latitude: 51.247, longitude: 22.5487, accuracy: 9, timestamp: Date.now() }),
    );
    await act(async () => {
      mockCamera.onBarcodeScanned?.({ data: code(EVENT_ID) });
      mockCamera.onBarcodeScanned?.({ data: code(EVENT_ID) });
      mockCamera.onBarcodeScanned?.({ data: code(EVENT_ID) });
    });

    expect(await screen.findByText('Jesteś na miejscu')).toBeOnTheScreen();
    expect(mockSupabase.rpc).toHaveBeenCalledTimes(1);
  });

  it('says "already checked in" for the event, and for the venue separately', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: { success: false, error: 'already_checked_in' },
      error: null,
    });
    await renderWithProviders(<CheckInScreen openedFromEventId={null} />);
    await screen.findByText('Zeskanuj kod przy wejściu');
    await act(() =>
      emitFix({ latitude: 51.247, longitude: 22.5487, accuracy: 9, timestamp: Date.now() }),
    );
    await scan(code(EVENT_ID));
    expect(await screen.findByText('Masz już check-in na tym wydarzeniu.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Zamknij' }));
    await renderWithProviders(<CheckInScreen openedFromEventId={null} />);
    await screen.findByText('Zeskanuj kod przy wejściu');
    await act(() =>
      emitFix({ latitude: 51.247, longitude: 22.5487, accuracy: 9, timestamp: Date.now() }),
    );
    await scan(code(EVENT_ID).replace('cq1.e.', 'cq1.v.'));
    expect(await screen.findByText(/Masz już check-in w tym miejscu/)).toBeOnTheScreen();
  });

  it('names the other place when the code was for another event', async () => {
    mockSupabase.rpc.mockResolvedValue(success({ event_title: 'Spacer po Starym Mieście' }));
    await renderWithProviders(<CheckInScreen openedFromEventId={EVENT_ID} />);
    await screen.findByText('Zeskanuj kod przy wejściu');
    await act(() =>
      emitFix({ latitude: 51.247, longitude: 22.5487, accuracy: 9, timestamp: Date.now() }),
    );
    await scan(code(OTHER_ID));

    expect(
      await screen.findByText(
        'Ten kod był z innego miejsca. Check-in zapisany: Spacer po Starym Mieście.',
      ),
    ).toBeOnTheScreen();
  });

  it('"too far" names the distance and a poor GPS reading, and lets the user scan again', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: { success: false, error: 'too_far', distance_m: 412 },
      error: null,
    });
    await renderWithProviders(<CheckInScreen openedFromEventId={null} />);
    await screen.findByText('Zeskanuj kod przy wejściu');
    await act(() =>
      emitFix({ latitude: 51.25, longitude: 22.55, accuracy: 18, timestamp: Date.now() }),
    );
    await scan(code(EVENT_ID));

    expect(await screen.findByText(/Jesteś za daleko od wejścia \(ok\. 412 m\)/)).toBeOnTheScreen();
    expect(screen.queryByText(/GPS mierzył z dokładnością/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Zeskanuj ponownie' }));
    expect(await screen.findByText('Zeskanuj kod przy wejściu')).toBeOnTheScreen();
  });

  it('adds the GPS accuracy to "too far" when the reading was poor', async () => {
    jest.useFakeTimers();
    mockSupabase.rpc.mockResolvedValue({
      data: { success: false, error: 'too_far', distance_m: 180 },
      error: null,
    });
    await renderWithProviders(<CheckInScreen openedFromEventId={null} />);
    await screen.findByText('Zeskanuj kod przy wejściu');
    await act(() =>
      emitFix({ latitude: 51.25, longitude: 22.55, accuracy: 48, timestamp: Date.now() }),
    );
    await scan(code(EVENT_ID));
    // A poor reading: the scanner waits for a better one first.
    expect(screen.getByText('Sprawdzamy, czy jesteś przy wejściu…')).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(8000);
    });
    jest.useRealTimers();

    expect(await screen.findByText(/GPS mierzył z dokładnością do 48 m/)).toBeOnTheScreen();
  });
});
