import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { ErrorState, SectionHeader, Skeleton, Text } from '@/ui';

import { usePassport } from '../hooks';
import { Stamp } from './Stamp';

const PER_ROW = 3;

/** Stamps three to a row. Missing ones stay visible as outlines – they show what is left. */
export function PassportGrid() {
  const { t } = useTranslation();
  const { spacing, typography, sizes } = useTheme();
  const gridWidth = PER_ROW * sizes.stamp + (PER_ROW - 1) * spacing.md;
  const passport = usePassport();
  const stamps = passport.data ?? [];
  const collected = stamps.filter((stamp) => stamp.collectedAt !== null).length;

  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader title={t('profile.passport')} />
      {passport.isPending ? (
        <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
          <Skeleton width="30%" height={typography.secondary.lineHeight} />
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} width={sizes.stamp} height={sizes.stamp} radius="pill" />
            ))}
          </View>
        </View>
      ) : passport.isError ? (
        <ErrorState onRetry={() => void passport.refetch()} retrying={passport.isFetching} />
      ) : (
        <>
          <Text variant="secondary">
            {collected === 0
              ? t('profile.passportEmpty')
              : t('profile.passportCount', { collected, count: stamps.length })}
          </Text>
          {/* Fixed 84 px stamps, 16 apart, three to a row. */}
          <View style={[styles.grid, { width: gridWidth, gap: spacing.md }]}>
            {stamps.map((stamp) => (
              <Stamp key={stamp.id} stamp={stamp} />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', maxWidth: '100%' },
});
