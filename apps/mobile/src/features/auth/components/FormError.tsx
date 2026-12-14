import { useTranslation } from 'react-i18next';

import { Text } from '@/ui';

import type { AuthErrorKey } from '../errors';
import { toAuthFlowError } from '../errors';

/** Message for a failed mutation, under the form. Nothing when there is no error. */
export function FormError({ error }: { error: unknown }) {
  const { t } = useTranslation();
  if (!error) return null;
  const key: AuthErrorKey = toAuthFlowError(error).key;
  return (
    <Text variant="secondary" color="danger" accessibilityRole="alert">
      {t(`auth.errors.${key}`)}
    </Text>
  );
}
