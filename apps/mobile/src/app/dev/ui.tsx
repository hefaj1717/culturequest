import { Redirect, Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ComponentGallery } from '@/features/dev/ComponentGallery';

/** Development-only route; production builds redirect home. */
export default function DevUiRoute() {
  const { t } = useTranslation();

  if (!__DEV__) return <Redirect href="/" />;

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: t('dev.title') }} />
      <ComponentGallery />
    </>
  );
}
