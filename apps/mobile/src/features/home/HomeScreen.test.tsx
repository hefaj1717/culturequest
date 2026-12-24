import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useMockApi } from '@/lib/mockApi';

import { renderWithProviders } from '../../../test/renderWithProviders';
import { HomeScreen } from './HomeScreen';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn(), push: jest.fn() } }));

beforeEach(() => useMockApi.setState({ mode: 'data', latencyMs: 0 }));

describe('HomeScreen', () => {
  it('shows the greeting, what is on now and the ranking, but no quests yet', async () => {
    await renderWithProviders(<HomeScreen />);

    expect(await screen.findByText(/, Tomek$/)).toBeOnTheScreen();
    expect(await screen.findByText('Koncert muzyki klezmerskiej')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: 'Jestem na miejscu' })).toHaveLength(1);
    expect(
      screen.getByRole('button', {
        name: 'Trwa też: Wystawa „Lublin nocą” – fotografie, Zamek Lubelski',
      }),
    ).toBeOnTheScreen();
    expect(await screen.findByText('UMCS')).toBeOnTheScreen();
    expect(screen.getByText('Twoja uczelnia')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Powiadomienia, 2 nowe' })).toBeOnTheScreen();
    // Quests ship in stage 6: hidden even in the dev bypass.
    expect(screen.queryByText('Twój aktywny quest')).toBeNull();
    expect(screen.queryByText('Lublin czterech kultur')).toBeNull();
  });

  it('"Wszystkie" opens the Discover tab', async () => {
    await renderWithProviders(<HomeScreen />);
    fireEvent.press(await screen.findByRole('button', { name: 'Wszystkie wydarzenia' }));
    expect(router.navigate).toHaveBeenCalledWith('/discover');
  });

  it('has a calm empty state', async () => {
    useMockApi.setState({ mode: 'empty' });
    await renderWithProviders(<HomeScreen />);
    expect(
      await screen.findByText('Na dziś i jutro nic więcej nie ma. Zajrzyj do Odkrywaj.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Teraz')).toBeNull();
  });

  it('offers a retry when loading fails', async () => {
    useMockApi.setState({ mode: 'error' });
    await renderWithProviders(<HomeScreen />);
    expect(
      (await screen.findAllByRole('button', { name: 'Spróbuj ponownie' })).length,
    ).toBeGreaterThan(0);
  });
});
