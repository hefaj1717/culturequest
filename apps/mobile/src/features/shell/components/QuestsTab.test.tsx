import { screen } from '@testing-library/react-native';

import QuestsRoute from '@/app/(tabs)/quests';

import { renderWithProviders } from '../../../../test/renderWithProviders';

describe('Quests tab', () => {
  it('says quests are coming soon, in words only', async () => {
    await renderWithProviders(<QuestsRoute />);

    expect(screen.getByRole('header', { name: 'Questy' })).toBeOnTheScreen();
    expect(screen.getByText('Wkrótce')).toBeOnTheScreen();
    expect(screen.getByText('Pierwsze questy po Lublinie są w przygotowaniu.')).toBeOnTheScreen();
    expect(screen.queryByText(/brak/i)).toBeNull();
  });
});
