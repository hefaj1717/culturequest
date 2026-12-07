import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { ErrorState, SectionHeader, Skeleton, Text } from '@/ui';

import { usePassport } from '../hooks';
import type { PassportStamp } from '../types';
import { Stamp } from './Stamp';

const PER_ROW = 3;

function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size));
  return rows;
}

/** Stamps three to a row. Missing ones stay visible as outlines – they show what is left. */
export function PassportGrid() {
  const { t } = useTranslation();
  const { spacing, typography } = useTheme();
  const passport = usePassport();
  const stamps = passport.data ?? [];
  const collected = stamps.filter((stamp) => stamp.collected_at !== null).length;

  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader title={t('profile.passport')} />
      {passport.isPending ? (
        <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
          <Skeleton width="30%" height={typography.secondary.lineHeight} />
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} width="30%" aspectRatio={1} radius="pill" />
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
          <View style={{ gap: spacing.md }}>
            {chunk<PassportStamp>(stamps, PER_ROW).map((row) => (
              <View key={row[0]?.id} style={{ flexDirection: 'row', gap: spacing.md }}>
                {row.map((stamp) => (
                  <Stamp key={stamp.id} stamp={stamp} />
                ))}
                {/* Keep the last row's stamps the same size as the full rows above. */}
                {Array.from({ length: PER_ROW - row.length }, (_, i) => (
                  <View key={`spacer-${i}`} style={{ flex: 1 }} />
                ))}
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}
