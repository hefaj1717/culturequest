import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { useMockApi } from '@/lib/mockApi';

import { renderWithProviders } from '../../../test/renderWithProviders';
import { DiscoverScreen } from './DiscoverScreen';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn(), push: jest.fn() } }));

beforeEach(() => useMockApi.setState({ mode: 'data', latencyMs: 0 }));

describe('DiscoverScreen', () => {
  it('lists events grouped by day, live ones as "Trwa do 15:15 · place"', async () => {
    await renderWithProviders(<DiscoverScreen />);
    // "Dziś" is also a filter chip, so look for the day heading by its role.
    expect(await screen.findByText('Koncert muzyki klezmerskiej')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Dziś' })).toBeOnTheScreen();
    expect(screen.getAllByText(/^Trwa do \d{1,2}:\d{2} · \S/)).toHaveLength(2);
    // Upcoming rows keep the same "[time] · [place]" shape.
    expect(screen.getAllByText(/^\d{1,2}:\d{2} · \S/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Za darmo · +40 XP').length).toBeGreaterThan(0);
  });

  it('filters to free events and searches without diacritics', async () => {
    await renderWithProviders(<DiscoverScreen />);
    await screen.findByText('Studencki stand-up');

    await fireEvent.press(screen.getByRole('button', { name: 'Za darmo' }));
    await waitFor(() => expect(screen.queryByText('Studencki stand-up')).toBeNull());

    await fireEvent.changeText(
      screen.getByLabelText('Wydarzenia, miejsca, organizatorzy'),
      'kaplicy',
    );
    await waitFor(() => expect(screen.queryByText('Spacer: Lublin wielu kultur')).toBeNull());
    expect(screen.getByText('Wieczór w Kaplicy Trójcy Świętej')).toBeOnTheScreen();
  });

  it('explains an empty result and clears the filters', async () => {
    await renderWithProviders(<DiscoverScreen />);
    await screen.findByText('Studencki stand-up');
    await fireEvent.changeText(
      screen.getByLabelText('Wydarzenia, miejsca, organizatorzy'),
      'opera',
    );

    await fireEvent.press(await screen.findByRole('button', { name: 'Wyczyść filtry' }));
    expect(await screen.findByText('Studencki stand-up')).toBeOnTheScreen();
  });

  it('shows the no-events state and the error state', async () => {
    useMockApi.setState({ mode: 'empty' });
    const { unmount } = await renderWithProviders(<DiscoverScreen />);
    expect(
      await screen.findByText('W najbliższych dniach nic nie zaplanowano. Zajrzyj jutro.'),
    ).toBeOnTheScreen();
    await unmount();

    useMockApi.setState({ mode: 'error' });
    await renderWithProviders(<DiscoverScreen />);
    expect(await screen.findByRole('button', { name: 'Spróbuj ponownie' })).toBeOnTheScreen();
  });

  it('switches to the map: pins per venue, a venue opens its events', async () => {
    await renderWithProviders(<DiscoverScreen />);
    await screen.findByText('Studencki stand-up');
    await fireEvent.press(screen.getByRole('tab', { name: 'Mapa' }));

    expect(await screen.findByLabelText('Mapa wydarzeń w Lublinie')).toBeOnTheScreen();
    const csk = await screen.findByRole('button', { name: 'Centrum Spotkań Kultur, 2 wydarzenia' });
    await fireEvent.press(csk);
    expect(await screen.findByText('Warsztaty sitodruku')).toBeOnTheScreen();
  });
});
