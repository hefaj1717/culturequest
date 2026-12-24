import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '../../../../test/renderWithProviders';
import { GateScreen } from './GateScreen';

function setup(view: 'waiting' | 'slow' | 'offline' | 'error') {
  const onRetry = jest.fn();
  const onSignOut = jest.fn();
  return {
    onRetry,
    onSignOut,
    render: () =>
      renderWithProviders(
        <GateScreen
          view={view}
          onRetry={onRetry}
          retrying={false}
          onSignOut={onSignOut}
          signingOut={false}
        />,
      ),
  };
}

describe('GateScreen', () => {
  it('waiting: a labelled indicator, no buttons yet', async () => {
    await setup('waiting').render();
    expect(screen.getByLabelText('Ładowanie')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each([
    [
      'slow',
      'Ładowanie trwa dłużej niż zwykle. Sprawdź internet i spróbuj ponownie albo wyloguj się.',
    ],
    ['offline', 'Brak połączenia. Spróbuj ponownie, gdy wróci internet, albo wyloguj się.'],
    ['error', 'Nie udało się wczytać Twojego konta. Spróbuj ponownie albo wyloguj się.'],
  ] as const)(
    '%s: explains and offers "Spróbuj ponownie" and "Wyloguj się"',
    async (view, text) => {
      const { onRetry, onSignOut, render } = setup(view);
      await render();

      expect(screen.getByText(text)).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Wyloguj się' }));
      expect(onRetry).toHaveBeenCalledTimes(1);
      expect(onSignOut).toHaveBeenCalledTimes(1);
    },
  );
});
