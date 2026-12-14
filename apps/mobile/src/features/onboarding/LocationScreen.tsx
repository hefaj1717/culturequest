import { useTranslation } from 'react-i18next';

import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { Button } from '@/ui';

/**
 * Explanation only. The system prompt comes at the first check-in, when the user sees why
 * the app needs it (stage 5).
 */
export function LocationScreen({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  return (
    <AuthLayout title={t('onboarding.location.title')} lead={t('onboarding.location.lead')}>
      <Button fullWidth label={t('onboarding.next')} onPress={onDone} />
    </AuthLayout>
  );
}
