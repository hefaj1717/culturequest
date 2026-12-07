import { FlashList } from '@shopify/flash-list';
import type { ReactElement } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from '@/ui';

import type { DaySection } from '../logic';
import type { EventListItem } from '../types';
import { useEventLabels } from '../useEventLabels';
import { EventRow } from './EventRow';

type Row =
  | { type: 'day'; key: string; title: string }
  | { type: 'event'; key: string; event: EventListItem; last: boolean };

export function toRows(sections: DaySection[], dayTitle: (date: Date) => string): Row[] {
  return sections.flatMap((section) => [
    { type: 'day' as const, key: `day-${section.key}`, title: dayTitle(section.date) },
    ...section.events.map((event, index) => ({
      type: 'event' as const,
      key: event.id,
      event,
      last: index === section.events.length - 1,
    })),
  ]);
}

interface DayGroupedListProps {
  sections: DaySection[];
  now: Date;
  onOpen: (event: EventListItem) => void;
  /** Shown instead of rows when there are none (empty or filtered-out state). */
  emptyComponent: ReactElement;
}

/** "Dziś", "Jutro", "Sobota 12 grudnia" – each followed by its events. */
export function DayGroupedList({ sections, now, onOpen, emptyComponent }: DayGroupedListProps) {
  const { spacing } = useTheme();
  const labels = useEventLabels();
  const rows = toRows(sections, (date) => labels.dayHeading(date, now));

  return (
    <FlashList
      data={rows}
      keyExtractor={(row) => row.key}
      getItemType={(row) => row.type}
      keyboardDismissMode="on-drag"
      ListEmptyComponent={emptyComponent}
      contentContainerStyle={{ paddingHorizontal: spacing.screen, paddingBottom: spacing.xxl }}
      renderItem={({ item }) =>
        item.type === 'day' ? (
          <View style={{ paddingTop: spacing.xl, paddingBottom: spacing.xxs }}>
            <Text variant="heading">{item.title}</Text>
          </View>
        ) : (
          <EventRow
            event={item.event}
            now={now}
            variant="discover"
            divider={!item.last}
            onPress={() => onOpen(item.event)}
          />
        )
      }
    />
  );
}
