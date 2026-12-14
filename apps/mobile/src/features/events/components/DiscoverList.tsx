import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button, EmptyState, ErrorState } from '@/ui';

import { flattenPages, useEventList } from '../hooks';
import { groupByDay } from '../logic';
import type { EventSearchParams } from '../types';
import { useOpenEvent } from '../useOpenEvent';
import { DayGroupedList } from './DayGroupedList';
import { EventRowSkeleton } from './EventRowSkeleton';

interface DiscoverListProps {
  params: EventSearchParams;
  now: Date;
  /** A search or filter is on: the empty state offers to clear them. */
  narrowed: boolean;
  onClear: () => void;
}

/** The list view of Odkrywaj with its four states and paging. */
export function DiscoverList({ params, now, narrowed, onClear }: DiscoverListProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const open = useOpenEvent();
  const list = useEventList(params);
  const sections = groupByDay(flattenPages(list.data), now);

  if (list.isPending) {
    return (
      <View
        accessible
        accessibilityLabel={t('common.loading')}
        style={{ paddingHorizontal: spacing.screen, paddingTop: spacing.xl }}
      >
        {[0, 1, 2, 3, 4].map((key) => (
          <EventRowSkeleton key={key} />
        ))}
      </View>
    );
  }
  if (list.isError && !list.data) {
    return (
      <View style={{ paddingHorizontal: spacing.screen }}>
        <ErrorState onRetry={() => void list.refetch()} retrying={list.isFetching} />
      </View>
    );
  }

  const footer = list.isFetchingNextPage ? (
    <View accessible accessibilityLabel={t('common.loading')}>
      <EventRowSkeleton />
      <EventRowSkeleton />
    </View>
  ) : list.isFetchNextPageError ? (
    <View style={{ paddingVertical: spacing.md }}>
      <Button variant="text" label={t('common.retry')} onPress={() => void list.fetchNextPage()} />
    </View>
  ) : null;

  return (
    <View style={styles.fill}>
      <DayGroupedList
        sections={sections}
        now={now}
        onOpen={open}
        footer={footer}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage && !list.isFetchNextPageError) {
            void list.fetchNextPage();
          }
        }}
        refreshing={list.isRefetching && !list.isFetchingNextPage && !list.isPlaceholderData}
        onRefresh={() => void list.refetch()}
        emptyComponent={
          narrowed ? (
            <EmptyState
              message={t('discover.empty')}
              action={{ label: t('discover.clearFilters'), onPress: onClear }}
            />
          ) : (
            <EmptyState message={t('discover.emptyNoEvents')} />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
