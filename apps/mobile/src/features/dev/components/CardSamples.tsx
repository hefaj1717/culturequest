import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Card, Image, ListItem, Text } from '@/ui';

import { DevSection } from './DevSection';

export function CardSamples() {
  const { t } = useTranslation();
  const { spacing } = useTheme();

  return (
    <DevSection title={t('dev.sectionCards')}>
      <Card flush onPress={() => undefined} accessibilityLabel={t('dev.sampleTitle')}>
        <Image placeName={t('dev.imagePlace')} style={{ borderRadius: 0 }} />
        <View style={{ padding: spacing.md, gap: spacing.xxs }}>
          <Text variant="title">{t('dev.sampleTitle')}</Text>
          <Text variant="secondary">{t('dev.cardBody')}</Text>
        </View>
      </Card>
      <View>
        <ListItem
          title={t('dev.listItemTitle')}
          subtitle={t('dev.listItemSubtitle')}
          onPress={() => undefined}
        />
        <ListItem
          title={t('dev.sampleItemTitle')}
          subtitle={t('dev.sampleSecondary')}
          trailing={<Text variant="secondary">{t('events.going', { count: 34 })}</Text>}
          divider={false}
        />
      </View>
    </DevSection>
  );
}
