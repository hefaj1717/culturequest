import { Alert } from 'react-native';

import i18n from '@/lib/i18n';

/**
 * Temporary target for buttons whose screen comes in a later stage (event details, scanner,
 * notifications, settings, ranking). Replace each call with a route when the screen exists.
 */
export function notBuiltYet(): void {
  Alert.alert(i18n.t('common.notBuiltTitle'), i18n.t('common.notBuiltBody'), [
    { text: i18n.t('common.ok') },
  ]);
}
