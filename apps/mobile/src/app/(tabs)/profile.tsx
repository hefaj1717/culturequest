import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { TabPlaceholder } from '@/features/shell/components/TabPlaceholder';
import { Button } from '@/ui';

export default function ProfileRoute() {
  const { t } = useTranslation();

  return (
    <TabPlaceholder title={t('profile.title')} message={t('profile.empty')}>
      {__DEV__ ? (
        <View>
          <Button
            variant="text"
            label={t('profile.devComponents')}
            onPress={() => router.push('/dev/ui')}
          />
        </View>
      ) : null}
    </TabPlaceholder>
  );
}
