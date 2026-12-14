import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EventRowSkeleton } from '@/features/events/components/EventRowSkeleton';
import { flattenPages, useEventList } from '@/features/events/hooks';
import { homeSearchParams, selectHomeEvents } from '@/features/events/logic';
import { useOpenEvent } from '@/features/events/useOpenEvent';
import { useUnreadNotificationsCount } from '@/features/notifications/hooks';
import { useMyProfile } from '@/features/profile/hooks';
import { openCheckIn } from '@/features/check-in/openCheckIn';
import { notBuiltYet } from '@/features/shell/notBuiltYet';
import { useMockData } from '@/lib/mockApi';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme';
import { ErrorState, Screen, Skeleton } from '@/ui';

import { HomeHeader } from './components/HomeHeader';
import { LiveNowSection } from './components/LiveNowSection';
import { QuestSection } from './components/QuestSection';
import { RankingSection } from './components/RankingSection';
import { UpcomingSection } from './components/UpcomingSection';

/** Answers "what can I do today?". Each section loads and fails on its own. */
export function HomeScreen() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const now = useNow();
  const open = useOpenEvent();
  const events = useEventList(homeSearchParams(now));
  const profile = useMyProfile();
  const unread = useUnreadNotificationsCount();
  // Quests (stage 6) and the ranking (stage 7) are mocks so far: dev bypass only.
  const showMockSections = useMockData();
  const { live, upcoming } = selectHomeEvents(flattenPages(events.data), now);
  const firstName = profile.isPending ? undefined : (profile.data?.firstName ?? null);
  const seeAll = () => router.navigate('/discover');

  return (
    <Screen scroll>
      <View style={{ gap: spacing.xxl }}>
        <HomeHeader
          now={now}
          firstName={firstName}
          unreadCount={unread.data ?? 0}
          onNotifications={notBuiltYet}
        />

        {events.isPending ? (
          <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
            <Skeleton aspectRatio={16 / 9} radius="card" />
            <View>
              <EventRowSkeleton lines={1} />
              <EventRowSkeleton lines={1} />
              <EventRowSkeleton lines={1} />
            </View>
          </View>
        ) : events.isError && !events.data ? (
          <ErrorState onRetry={() => void events.refetch()} retrying={events.isFetching} />
        ) : (
          <>
            <LiveNowSection
              events={live}
              onOpen={open}
              onCheckIn={(event) => openCheckIn(event.id)}
            />
            <UpcomingSection events={upcoming} now={now} onOpen={open} onSeeAll={seeAll} />
          </>
        )}

        {showMockSections ? (
          <>
            <QuestSection onOpen={notBuiltYet} />
            <RankingSection onSeeAll={notBuiltYet} />
          </>
        ) : null}
      </View>
    </Screen>
  );
}
