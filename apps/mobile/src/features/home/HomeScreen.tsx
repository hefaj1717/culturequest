import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EventRowSkeleton } from '@/features/events/components/EventRowSkeleton';
import { useEvents } from '@/features/events/hooks';
import { selectHomeEvents } from '@/features/events/logic';
import { useUnreadNotificationsCount } from '@/features/notifications/hooks';
import { useMyProfile } from '@/features/profile/hooks';
import { notBuiltYet } from '@/features/shell/notBuiltYet';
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
  const events = useEvents();
  const profile = useMyProfile();
  const unread = useUnreadNotificationsCount();
  const { live, upcoming } = selectHomeEvents(events.data ?? [], now);
  const firstName = profile.isPending ? undefined : (profile.data?.first_name ?? null);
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
        ) : events.isError ? (
          <ErrorState onRetry={() => void events.refetch()} retrying={events.isFetching} />
        ) : (
          <>
            <LiveNowSection events={live} onOpen={notBuiltYet} onCheckIn={notBuiltYet} />
            <UpcomingSection events={upcoming} now={now} onOpen={notBuiltYet} onSeeAll={seeAll} />
          </>
        )}

        <QuestSection onOpen={notBuiltYet} />
        <RankingSection onSeeAll={notBuiltYet} />
      </View>
    </Screen>
  );
}
