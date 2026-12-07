import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EventRow } from '@/features/events/components/EventRow';
import type { EventListItem } from '@/features/events/types';
import { useTheme } from '@/theme';
import { EmptyState, SectionHeader } from '@/ui';

interface UpcomingSectionProps {
  events: EventListItem[];
  now: Date;
  onOpen: (event: EventListItem) => void;
  onSeeAll: () => void;
}

export function UpcomingSection({ events, now, onOpen, onSeeAll }: UpcomingSectionProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();

  return (
    <View style={{ gap: spacing.xxs }}>
      <SectionHeader
        title={t('home.upcoming')}
        action={{
          label: t('home.all'),
          accessibilityLabel: t('home.allEvents'),
          onPress: onSeeAll,
        }}
      />
      {events.length === 0 ? (
        <EmptyState
          message={t('home.upcomingEmpty')}
          action={{ label: t('home.upcomingEmptyAction'), onPress: onSeeAll }}
        />
      ) : (
        events.map((event, index) => (
          <EventRow
            key={event.id}
            event={event}
            now={now}
            variant="home"
            onPress={() => onOpen(event)}
            divider={index < events.length - 1}
          />
        ))
      )}
    </View>
  );
}
