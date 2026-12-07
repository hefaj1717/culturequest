import { fireEvent, render, screen } from '@testing-library/react-native';

import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';

describe('EmptyState', () => {
  it('shows the sentence and an optional action', async () => {
    const onPress = jest.fn();
    await render(
      <EmptyState
        message="Na dziś nie ma więcej wydarzeń."
        action={{ label: 'Pokaż cały tydzień', onPress }}
      />,
    );

    expect(screen.getByText('Na dziś nie ma więcej wydarzeń.')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Pokaż cały tydzień' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders without an action', async () => {
    await render(<EmptyState message="Pusto." />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('ErrorState', () => {
  it('uses the translated copy and retries', async () => {
    const onRetry = jest.fn();
    await render(<ErrorState onRetry={onRetry} />);

    expect(screen.getByText('Coś poszło nie tak')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
