import { render, screen } from '@testing-library/react-native';

import { Image } from './Image';

describe('Image', () => {
  it('shows a plate with the place name when there is no photo', async () => {
    await render(<Image placeName="Zamek Lubelski" />);

    expect(screen.getByText('Zamek Lubelski')).toBeOnTheScreen();
    expect(screen.getByLabelText('Brak zdjęcia: Zamek Lubelski')).toBeOnTheScreen();
  });

  it('labels a photo with the place name by default', async () => {
    await render(<Image uri="https://example.com/zamek.jpg" placeName="Zamek Lubelski" />);

    expect(screen.getByLabelText('Zamek Lubelski')).toBeOnTheScreen();
    expect(screen.queryByText('Zamek Lubelski')).toBeNull();
  });
});
