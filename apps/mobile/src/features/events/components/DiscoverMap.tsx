import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { EmptyState, ErrorState, Skeleton } from '@/ui';

import { useEventMap } from '../hooks';
import type { EventListItem, EventSearchParams } from '../types';
import { loadEventMap } from './loadEventMap';

const EventMap = lazy(loadEventMap);

interface DiscoverMapProps {
  params: EventSearchParams;
  now: Date;
  narrowed: boolean;
  onClear: () => void;
  onOpen: (event: EventListItem) => void;
}

function MapSkeleton() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={t('common.loading')}
      style={[styles.fill, { padding: spacing.screen }]}
    >
      <Skeleton radius="card" style={styles.fill} />
    </View>
  );
}

/** Map view of Odkrywaj: the same filters, one page of up to 200 events. */
export function DiscoverMap({ params, now, narrowed, onClear, onOpen }: DiscoverMapProps) {
  const { t } = useTranslation();
  const { spacing, colors, radius, sizes } = useTheme();
  const map = useEventMap(params, true);

  if (map.isPending) return <MapSkeleton />;
  if (map.isError && !map.data) {
    return (
      <View style={{ paddingHorizontal: spacing.screen }}>
        <ErrorState onRetry={() => void map.refetch()} retrying={map.isFetching} />
      </View>
    );
  }
  const events = map.data.items;

  return (
    <View style={[styles.fill, { marginTop: spacing.md }]}>
      <Suspense fallback={<MapSkeleton />}>
        <EventMap events={events} now={now} onOpen={onOpen} />
      </Suspense>
      {events.length === 0 ? (
        <View
          style={[
            styles.emptyOverlay,
            {
              margin: spacing.screen,
              paddingHorizontal: spacing.md,
              borderRadius: radius.card,
              borderWidth: sizes.hairline,
              borderColor: colors.border,
              backgroundColor: colors.background,
            },
          ]}
        >
          {narrowed ? (
            <EmptyState
              message={t('discover.empty')}
              action={{ label: t('discover.clearFilters'), onPress: onClear }}
            />
          ) : (
            <EmptyState message={t('discover.emptyNoEvents')} />
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  emptyOverlay: { position: 'absolute', left: 0, right: 0, top: 0 },
});
