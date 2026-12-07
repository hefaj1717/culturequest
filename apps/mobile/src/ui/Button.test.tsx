import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from './Button';

describe('Button', () => {
  it('calls onPress and exposes an accessible button', async () => {
    const onPress = jest.fn();
    await render(<Button label="Wybieram się" onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Wybieram się' });
    fireEvent.press(button);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire when disabled and reports the state', async () => {
    const onPress = jest.fn();
    await render(<Button label="Zapisz" disabled onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Zapisz' });
    fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });

  it('is busy and inert while loading', async () => {
    const onPress = jest.fn();
    await render(<Button label="Zapisz" loading onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Zapisz' });
    fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeBusy();
  });
});
