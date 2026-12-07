import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { useTheme } from '@/theme';
import { Chip } from '@/ui';

import type { EventFilters } from '../logic';

interface FilterBarProps {
  filters: EventFilters;
  onChange: (filters: EventFilters) => void;
  onOpenCategories: () => void;
}

/** One row: Dziś, Ten weekend, Za darmo, Po angielsku, Kategorie (opens a sheet). */
export function FilterBar({ filters, onChange, onOpenCategories }: FilterBarProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const toggleWhen = (when: 'today' | 'weekend') =>
    onChange({ ...filters, when: filters.when === when ? null : when });
  const categoryCount = filters.categories.length;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={t('discover.filters')}
      style={{ marginHorizontal: -spacing.screen, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: spacing.screen, gap: spacing.xs }}
    >
      <Chip
        label={t('discover.filterToday')}
        selected={filters.when === 'today'}
        onPress={() => toggleWhen('today')}
      />
      <Chip
        label={t('discover.filterWeekend')}
        selected={filters.when === 'weekend'}
        onPress={() => toggleWhen('weekend')}
      />
      <Chip
        label={t('discover.filterFree')}
        selected={filters.free}
        onPress={() => onChange({ ...filters, free: !filters.free })}
      />
      <Chip
        label={t('discover.filterEnglish')}
        selected={filters.english}
        onPress={() => onChange({ ...filters, english: !filters.english })}
      />
      <Chip
        label={
          categoryCount > 0
            ? t('discover.filterCategoriesCount', { count: categoryCount })
            : t('discover.filterCategories')
        }
        selected={categoryCount > 0}
        onPress={onOpenCategories}
      />
    </ScrollView>
  );
}
