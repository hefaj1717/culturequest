import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { notBuiltYet } from '@/features/shell/notBuiltYet';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme';
import { EmptyState, ErrorState, Screen, SearchField, SegmentedControl, Text } from '@/ui';

import { CategorySheet } from './components/CategorySheet';
import { DayGroupedList } from './components/DayGroupedList';
import { EventRowSkeleton } from './components/EventRowSkeleton';
import { FilterBar } from './components/FilterBar';
import { useEvents } from './hooks';
import {
  activeFilterCount,
  applyFilters,
  groupByDay,
  NO_FILTERS,
  type EventFilters,
} from './logic';

type DiscoverView = 'list' | 'map';

export function DiscoverScreen() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const now = useNow();
  const events = useEvents();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<EventFilters>(NO_FILTERS);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const all = events.data ?? [];
  const visible = applyFilters(all, filters, query, now);
  const sections = groupByDay(visible, now);
  const narrowed = activeFilterCount(filters) > 0 || query.trim() !== '';

  const onViewChange = (next: DiscoverView) => {
    // The map comes in a later stage of stage 4; the list stays selected until then.
    if (next === 'map') notBuiltYet();
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.screen, paddingTop: spacing.md, gap: spacing.md }}>
        <View style={[styles.titleRow, { gap: spacing.sm }]}>
          <Text variant="display" style={styles.title}>
            {t('discover.title')}
          </Text>
          <SegmentedControl<DiscoverView>
            accessibilityLabel={t('discover.view')}
            value="list"
            onChange={onViewChange}
            options={[
              { value: 'list', label: t('discover.viewList') },
              { value: 'map', label: t('discover.viewMap') },
            ]}
          />
        </View>
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder={t('discover.searchPlaceholder')}
        />
        <FilterBar
          filters={filters}
          onChange={setFilters}
          onOpenCategories={() => setCategoriesOpen(true)}
        />
      </View>

      {events.isPending ? (
        <View
          accessible
          accessibilityLabel={t('common.loading')}
          style={{ paddingHorizontal: spacing.screen, paddingTop: spacing.xl }}
        >
          {[0, 1, 2, 3, 4].map((key) => (
            <EventRowSkeleton key={key} />
          ))}
        </View>
      ) : events.isError ? (
        <View style={{ paddingHorizontal: spacing.screen }}>
          <ErrorState onRetry={() => void events.refetch()} retrying={events.isFetching} />
        </View>
      ) : (
        <View style={styles.fill}>
          <DayGroupedList
            sections={sections}
            now={now}
            onOpen={notBuiltYet}
            emptyComponent={
              narrowed ? (
                <EmptyState
                  message={t('discover.empty')}
                  action={{
                    label: t('discover.clearFilters'),
                    onPress: () => {
                      setFilters(NO_FILTERS);
                      setQuery('');
                    },
                  }}
                />
              ) : (
                <EmptyState message={t('discover.emptyNoEvents')} />
              )
            }
          />
        </View>
      )}

      <CategorySheet
        visible={categoriesOpen}
        selected={filters.categories}
        countFor={(categories) => applyFilters(all, { ...filters, categories }, query, now).length}
        onApply={(categories) => {
          setFilters({ ...filters, categories });
          setCategoriesOpen(false);
        }}
        onClose={() => setCategoriesOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flexShrink: 1 },
  fill: { flex: 1 },
});
