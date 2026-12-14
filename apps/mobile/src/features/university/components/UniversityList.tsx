import { FlashList } from '@shopify/flash-list';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { EmptyState, ErrorState, ListItem, SearchField, Skeleton } from '@/ui';

import { useUniversities } from '../hooks';
import { filterUniversities } from '../logic';
import type { University } from '../types';

const SKELETON_ROWS = 3;

export interface UniversityListProps {
  onPick: (university: University) => void;
  disabled?: boolean;
}

/** Search field and the list, with loading, empty, error and data states. */
export function UniversityList({ onPick, disabled = false }: UniversityListProps) {
  const { t } = useTranslation();
  const { spacing, sizes } = useTheme();
  const universities = useUniversities();
  const [query, setQuery] = useState('');

  if (universities.isPending) {
    return (
      <View style={{ gap: spacing.xs }} accessibilityLabel={t('common.loading')}>
        {Array.from({ length: SKELETON_ROWS }, (_, i) => (
          <Skeleton key={i} height={sizes.listItemMinHeight} radius="field" />
        ))}
      </View>
    );
  }
  if (universities.isError) {
    return (
      <ErrorState onRetry={() => void universities.refetch()} retrying={universities.isFetching} />
    );
  }

  const visible = filterUniversities(universities.data, query);
  return (
    <View style={{ gap: spacing.sm }}>
      <SearchField value={query} onChangeText={setQuery} placeholder={t('university.search')} />
      {visible.length === 0 ? (
        <EmptyState
          message={query ? t('university.noResults', { query }) : t('university.noneInCity')}
        />
      ) : (
        <FlashList
          data={visible}
          scrollEnabled={false}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ListItem
              title={item.name}
              subtitle={item.shortName}
              divider
              onPress={disabled ? undefined : () => onPick(item)}
              accessibilityLabel={item.name}
            />
          )}
        />
      )}
    </View>
  );
}
