import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { pickHomeQuest, useMyQuests } from '@/features/quests/hooks';
import { useTheme } from '@/theme';
import { EmptyState, ErrorState, ProgressBar, SectionHeader, Skeleton, Text } from '@/ui';

export function QuestSection({ onOpen }: { onOpen: (questId: string) => void }) {
  const { t } = useTranslation();
  const { spacing, sizes, typography, motion } = useTheme();
  const quests = useMyQuests();
  const picked = quests.data ? pickHomeQuest(quests.data) : null;

  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader title={picked?.suggested ? t('home.questSuggestion') : t('home.quest')} />
      {quests.isPending ? (
        <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.xs }}>
          <Skeleton width="60%" height={typography.itemTitle.lineHeight} />
          <Skeleton width="30%" height={typography.secondary.lineHeight} />
          <Skeleton height={sizes.progressHeight} radius="pill" />
        </View>
      ) : quests.isError ? (
        <ErrorState onRetry={() => void quests.refetch()} retrying={quests.isFetching} />
      ) : !picked ? (
        <EmptyState message={t('home.questEmpty')} />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={picked.quest.title}
          onPress={() => onOpen(picked.quest.id)}
          style={({ pressed }) => ({
            gap: spacing.xs,
            opacity: pressed ? motion.pressedOpacity : 1,
          })}
        >
          <Text variant="itemTitle">{picked.quest.title}</Text>
          {picked.suggested ? (
            <Text variant="secondary">
              {t('quests.summary', {
                stops: t('quests.stops', { count: picked.quest.stops_total }),
                xp: picked.quest.xp_reward,
              })}
            </Text>
          ) : (
            <>
              <Text variant="secondary">
                {t('quests.progress', {
                  done: picked.quest.stops_completed,
                  count: picked.quest.stops_total,
                })}
              </Text>
              <ProgressBar
                value={picked.quest.stops_completed / picked.quest.stops_total}
                accessibilityLabel={t('quests.progress', {
                  done: picked.quest.stops_completed,
                  count: picked.quest.stops_total,
                })}
              />
            </>
          )}
        </Pressable>
      )}
    </View>
  );
}
