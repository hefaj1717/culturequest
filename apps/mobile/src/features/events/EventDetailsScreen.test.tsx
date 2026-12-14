import { fireEvent, screen } from '@testing-library/react-native';

import { useMockApi } from '@/lib/mockApi';

import { renderWithProviders } from '../../../test/renderWithProviders';
import { EventDetailsScreen } from './EventDetailsScreen';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn(), back: jest.fn(), canGoBack: () => true },
}));

beforeEach(() => useMockApi.setState({ enabled: true, mode: 'data', latencyMs: 0 }));

describe('EventDetailsScreen', () => {
  it('shows the facts, the description and who is going', async () => {
    await renderWithProviders(<EventDetailsScreen eventId="event-spacer-teatr-nn" />);

    expect(await screen.findByText('Spacer: Lublin wielu kultur')).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: 'Organizator: Ośrodek „Brama Grodzka – Teatr NN”' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Teatr NN, ul. Grodzka 21')).toBeOnTheScreen();
    expect(screen.getByText('Wstęp wolny')).toBeOnTheScreen();
    expect(screen.getByText('Po polsku i angielsku')).toBeOnTheScreen();
    expect(screen.getByText('40 XP i pieczątka do paszportu')).toBeOnTheScreen();
    expect(await screen.findByText(/^Półtorej godziny pieszo/)).toBeOnTheScreen();
    expect(screen.getByText('18 osób się wybiera')).toBeOnTheScreen();
  });

  it('"Wybieram się" flips at once and counts the user in', async () => {
    await renderWithProviders(<EventDetailsScreen eventId="event-spacer-teatr-nn" />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Wybieram się' }));

    expect(await screen.findByRole('button', { name: 'Wybierasz się' })).toBeOnTheScreen();
    expect(screen.getByText('19 osób się wybiera')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Wybierasz się' }));
    expect(await screen.findByRole('button', { name: 'Wybieram się' })).toBeOnTheScreen();
    expect(await screen.findByText('18 osób się wybiera')).toBeOnTheScreen();
  });

  it('offers the check-in while the event is on', async () => {
    await renderWithProviders(<EventDetailsScreen eventId="event-klezmer-csk" />);
    expect(await screen.findByRole('button', { name: 'Zrób check-in' })).toBeOnTheScreen();
    expect(screen.getByText('Bilety: 25 zł')).toBeOnTheScreen();
    // Music without words: no language line.
    expect(screen.queryByText(/^Po /)).toBeNull();
  });

  it('says so when the event is gone, and offers a retry on other errors', async () => {
    const { unmount } = await renderWithProviders(<EventDetailsScreen eventId="missing" />);
    expect(
      await screen.findByText('Tego wydarzenia już nie ma. Mogło zostać odwołane.'),
    ).toBeOnTheScreen();
    await unmount();

    useMockApi.setState({ mode: 'error' });
    await renderWithProviders(<EventDetailsScreen eventId="event-klezmer-csk" />);
    expect(await screen.findByRole('button', { name: 'Spróbuj ponownie' })).toBeOnTheScreen();
  });
});
