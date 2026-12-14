import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EventRowSkeleton } from '@/features/events/components/EventRowSkeleton';
import { formatDayMonth } from '@/lib/format';
import { useTheme } from '@/theme';
import { EmptyState, ErrorState, ListItem, SectionHeader } from '@/ui';

import { useVisitHistory } from '../hooks';

/** Recent check-ins, newest first. */
export function VisitHistory() {
  const { t, i18n } = useTranslation();
  const { spacing } = useTheme();
  const history = useVisitHistory();
  const items = history.data ?? [];

  return (
    <View style={{ gap: spacing.xxs }}>
      <SectionHeader title={t('profile.history')} />
      {history.isPending ? (
        <View accessible accessibilityLabel={t('common.loading')}>
          <EventRowSkeleton lines={1} />
          <EventRowSkeleton lines={1} />
        </View>
      ) : history.isError ? (
        <ErrorState onRetry={() => void history.refetch()} retrying={history.isFetching} />
      ) : items.length === 0 ? (
        <EmptyState message={t('profile.historyEmpty')} />
      ) : (
        items.map((item, index) => (
          <ListItem
            key={item.id}
            title={item.eventTitle ?? item.venueName}
            subtitle={t('profile.historyLine', {
              date: formatDayMonth(new Date(item.createdAt), i18n.language),
              place: item.venueName,
              xp: item.xpEarned,
            })}
            divider={index < items.length - 1}
          />
        ))
      )}
    </View>
  );
}
