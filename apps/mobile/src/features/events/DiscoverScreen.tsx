import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme';
import { Screen, SearchField, SegmentedControl, Text } from '@/ui';

import { CategorySheet } from './components/CategorySheet';
import { DiscoverList } from './components/DiscoverList';
import { DiscoverMap } from './components/DiscoverMap';
import { FilterBar } from './components/FilterBar';
import { MAP_PAGE_SIZE } from './logic';
import { useDiscoverSearch } from './useDiscoverSearch';
import { useOpenEvent } from './useOpenEvent';

type DiscoverView = 'list' | 'map';

export function DiscoverScreen() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const now = useNow();
  const search = useDiscoverSearch(now);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [view, setView] = useState<DiscoverView>('list');
  const open = useOpenEvent();

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.screen, paddingTop: spacing.md, gap: spacing.md }}>
        <View style={[styles.titleRow, { gap: spacing.sm }]}>
          <Text variant="display" style={styles.title}>
            {t('discover.title')}
          </Text>
          <SegmentedControl<DiscoverView>
            accessibilityLabel={t('discover.view')}
            value={view}
            onChange={setView}
            options={[
              { value: 'list', label: t('discover.viewList') },
              { value: 'map', label: t('discover.viewMap') },
            ]}
          />
        </View>
        <SearchField
          value={search.query}
          onChangeText={search.setQuery}
          placeholder={t('discover.searchPlaceholder')}
        />
        <FilterBar
          filters={search.filters}
          onChange={search.setFilters}
          onOpenCategories={() => setCategoriesOpen(true)}
        />
      </View>

      {view === 'list' ? (
        <DiscoverList
          params={search.params}
          now={now}
          narrowed={search.narrowed}
          onClear={search.clear}
        />
      ) : (
        <DiscoverMap
          params={{ ...search.params, limit: MAP_PAGE_SIZE }}
          now={now}
          narrowed={search.narrowed}
          onClear={search.clear}
          onOpen={open}
        />
      )}

      <CategorySheet
        visible={categoriesOpen}
        selected={search.filters.categories}
        onApply={(categories) => {
          search.setFilters({ ...search.filters, categories });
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
});
