import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { Button, Text } from '@/ui';

import { useCompleteOnboarding } from './hooks';
import { requestNotificationPermission } from './permissions';

/** Last step. Either answer finishes onboarding; the system prompt can be declined. */
export function NotificationsScreen() {
  const { t } = useTranslation();
  const complete = useCompleteOnboarding();
  const [asking, setAsking] = useState(false);

  const finish = () => complete.mutate(undefined);

  return (
    <AuthLayout
      title={t('onboarding.notifications.title')}
      lead={t('onboarding.notifications.lead')}
    >
      {complete.isError ? (
        <Text variant="secondary" color="danger" accessibilityRole="alert">
          {t('common.errorBody')}
        </Text>
      ) : null}
      <Button
        fullWidth
        label={t('onboarding.notifications.enable')}
        loading={asking || complete.isPending}
        onPress={async () => {
          setAsking(true);
          // A refusal or a failing prompt must not block the user from entering the app.
          await requestNotificationPermission().catch(() => false);
          setAsking(false);
          finish();
        }}
      />
      <Button
        variant="text"
        label={t('onboarding.notifications.later')}
        disabled={complete.isPending}
        onPress={finish}
      />
    </AuthLayout>
  );
}
