import { screen } from '@testing-library/react-native';

import { useMockApi } from '@/lib/mockApi';

import { renderWithProviders } from '../../../test/renderWithProviders';
import { ProfileScreen } from './ProfileScreen';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn() },
  useFocusEffect: jest.fn(),
}));

beforeEach(() => useMockApi.setState({ mode: 'data', latencyMs: 0 }));

describe('ProfileScreen', () => {
  it('shows level, XP, tokens, passport, rewards and history', async () => {
    await renderWithProviders(<ProfileScreen />);

    expect(await screen.findByText('Tomek Wiśniewski')).toBeOnTheScreen();
    expect(screen.getByText('Poziom 3 · Odkrywca')).toBeOnTheScreen();
    expect(screen.getByLabelText('1 240 XP')).toBeOnTheScreen();
    expect(screen.getByText('260 XP do poziomu Influencer')).toBeOnTheScreen();
    expect(screen.getByText('35 żetonów do wydania')).toBeOnTheScreen();
    expect(await screen.findByText('6 z 9 pieczątek')).toBeOnTheScreen();
    expect(screen.getByLabelText('Klub Studencki Graffiti, jeszcze nie zebrana')).toBeOnTheScreen();
    expect(await screen.findByText('Brakuje 15 żetonów')).toBeOnTheScreen();
    expect(screen.getAllByText('Możesz odebrać teraz')).toHaveLength(2);
    expect(await screen.findByText('Przegląd piosenki studenckiej')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Ustawienia' })).toBeOnTheScreen();
  });

  it('shows empty sections for a new account', async () => {
    useMockApi.setState({ mode: 'empty' });
    await renderWithProviders(<ProfileScreen />);
    expect(
      await screen.findByText('Pierwszą pieczątkę dostaniesz po check-inie na wydarzeniu.'),
    ).toBeOnTheScreen();
    expect(
      await screen.findByText('Tu zobaczysz wydarzenia, na których zrobisz check-in.'),
    ).toBeOnTheScreen();
  });

  it('offers a retry when the profile fails to load', async () => {
    useMockApi.setState({ mode: 'error' });
    await renderWithProviders(<ProfileScreen />);
    expect(await screen.findByRole('button', { name: 'Spróbuj ponownie' })).toBeOnTheScreen();
  });
});
