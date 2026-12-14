import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';

import { openCheckIn } from '@/features/check-in/openCheckIn';
import { notBuiltYet } from '@/features/shell/notBuiltYet';
import { openDirections } from '@/lib/maps';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme';
import { EmptyState, ErrorState, Screen, Skeleton, Text, useScreenBanner } from '@/ui';

import { EventNotFoundError } from './api';
import { EventActionBar } from './components/EventActionBar';
import { EventDescription } from './components/EventDescription';
import { EventFacts } from './components/EventFacts';
import { EventHero } from './components/EventHero';
import { useEventDetails, useSetGoing } from './hooks';
import { eventAction } from './logic';
import type { EventDetails } from './types';
import { useEventLabels } from './useEventLabels';

interface EventDetailsScreenProps {
  eventId: string;
}

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/discover');
}

function DetailsSkeleton() {
  const { t } = useTranslation();
  const { spacing, typography, sizes } = useTheme();
  const { width, height } = useWindowDimensions();
  return (
    <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
      <Skeleton aspectRatio={width / Math.round(height * sizes.heroFraction)} radius="none" />
      <View style={{ paddingHorizontal: spacing.screen, gap: spacing.md }}>
        <Skeleton width="80%" height={typography.display.lineHeight} />
        <Skeleton width="50%" height={typography.body.lineHeight} />
        <Skeleton height={sizes.thumbnail} />
      </View>
    </View>
  );
}

/** Photo, title, organizer, facts, description, who is going, and one sticky action. */
export function EventDetailsScreen({ eventId }: EventDetailsScreenProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const now = useNow();
  const labels = useEventLabels();
  const details = useEventDetails(eventId);
  const setGoing = useSetGoing();
  const banner = useScreenBanner();

  if (!details.data) {
    return (
      <Screen padded={false} edges={['top', 'bottom']}>
        {details.isPending ? (
          <DetailsSkeleton />
        ) : details.error instanceof EventNotFoundError ? (
          <EmptyState
            message={t('events.details.notFound')}
            action={{ label: t('common.back'), onPress: goBack }}
          />
        ) : (
          <View style={{ paddingHorizontal: spacing.screen }}>
            <ErrorState onRetry={() => void details.refetch()} retrying={details.isFetching} />
          </View>
        )}
      </Screen>
    );
  }

  const event: EventDetails = details.data;
  // Until the request returns, the screen runs on the list row: no description, no check-in.
  const complete = !details.isPlaceholderData;
  const share = () =>
    void Share.share({
      message: t('events.details.shareMessage', {
        title: event.title,
        when: labels.dateRange(event),
        place: event.venue.name,
      }),
    });

  return (
    <Screen padded={false} edges={[]}>
      <ScrollView style={styles.fill} contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <EventHero event={event} onBack={goBack} onShare={share} />
        {banner}
        <View
          style={{ paddingHorizontal: spacing.screen, paddingTop: spacing.lg, gap: spacing.lg }}
        >
          <View style={{ gap: spacing.xs }}>
            <Text variant="display">{event.title}</Text>
            <Text
              variant="body"
              color="primary"
              accessibilityRole="link"
              accessibilityLabel={t('events.details.organizerLabel', {
                name: event.organizer.name,
              })}
              // The organizer profile arrives in stage 7.
              onPress={notBuiltYet}
            >
              {event.organizer.name}
            </Text>
          </View>
          <EventFacts event={event} onDirections={() => void openDirections({ ...event.venue })} />
          <EventDescription text={complete ? event.description : undefined} />
          <Text variant="body" color="textSecondary">
            {event.goingCount > 0
              ? t('events.going', { count: event.goingCount })
              : t('events.details.nobodyYet')}
          </Text>
        </View>
      </ScrollView>
      <EventActionBar
        action={eventAction({ ...event, hasCheckedIn: complete && event.hasCheckedIn }, now)}
        isGoing={event.isGoing}
        xpReward={event.xpReward}
        goingFailed={setGoing.isError}
        onCheckIn={() => openCheckIn(event.id)}
        onToggleGoing={() => {
          setGoing.reset();
          setGoing.mutate({ event, going: !event.isGoing });
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
