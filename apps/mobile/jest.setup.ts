import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

import i18n from '@/lib/i18n';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

// Tests assert on Polish copy regardless of the machine's locale.
void i18n.changeLanguage('pl');
