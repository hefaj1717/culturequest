import { screen } from '@testing-library/react-native';

import { OfflineBanner } from '@/features/shell/components/OfflineBanner';

import { renderWithProviders } from '../../test/renderWithProviders';
import { ScreenBannerContext } from './ScreenBanner';
import { Screen } from './Screen';
import { Text } from './Text';

describe('screen banner', () => {
  it('shows "Brak połączenia" above the content of every screen with a top edge', async () => {
    await renderWithProviders(
      <ScreenBannerContext.Provider value={<OfflineBanner />}>
        <Screen>
          <Text>Treść</Text>
        </Screen>
      </ScreenBannerContext.Provider>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Brak połączenia. Widzisz ostatnio pobrane dane.',
    );
  });

  it('leaves full-bleed screens to place it themselves', async () => {
    await renderWithProviders(
      <ScreenBannerContext.Provider value={<OfflineBanner />}>
        <Screen edges={[]}>
          <Text>Treść</Text>
        </Screen>
      </ScreenBannerContext.Provider>,
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
