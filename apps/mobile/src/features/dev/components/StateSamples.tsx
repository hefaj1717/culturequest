import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { EmptyState, ErrorState, Skeleton } from '@/ui';

import { DevSection } from './DevSection';

export function StateSamples() {
  const { t } = useTranslation();
  const { spacing, typography } = useTheme();

  return (
    <DevSection title={t('dev.sectionStates')}>
      {/* Skeleton mirrors a list row: title line, secondary line. */}
      <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.xs }}>
        <Skeleton aspectRatio={16 / 9} radius="image" />
        <Skeleton width="70%" height={typography.itemTitle.lineHeight ?? spacing.lg} />
        <Skeleton width="45%" height={typography.secondary.lineHeight ?? spacing.md} />
      </View>
      <EmptyState
        message={t('dev.emptySample')}
        action={{ label: t('dev.emptyAction'), onPress: () => undefined }}
      />
      <ErrorState onRetry={() => undefined} />
    </DevSection>
  );
}
