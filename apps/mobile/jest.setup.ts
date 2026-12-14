import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

import i18n from '@/lib/i18n';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);
jest.mock('@react-native-community/netinfo', () =>
  jest.requireActual('@react-native-community/netinfo/jest/netinfo-mock'),
);

// Jest cannot run dynamic import(); the lazily loaded map comes in through a plain require.
jest.mock('@/features/events/components/loadEventMap', () => ({
  loadEventMap: () => Promise.resolve(jest.requireActual('@/features/events/components/EventMap')),
}));

// Tests assert on Polish copy regardless of the machine's locale.
void i18n.changeLanguage('pl');
