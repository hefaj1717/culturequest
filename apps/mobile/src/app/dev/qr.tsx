import { Redirect, Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { QrTestScreen } from '@/features/dev/QrTestScreen';

/** Development-only route; production builds redirect home. */
export default function DevQrRoute() {
  const { t } = useTranslation();

  if (!__DEV__) return <Redirect href="/" />;

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: t('dev.qr.title') }} />
      <QrTestScreen />
    </>
  );
}
