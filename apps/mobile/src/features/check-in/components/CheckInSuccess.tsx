import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';
import { Button, Screen, Text } from '@/ui';

import { levelKey } from '../../profile/logic';
import { isLevelUp, isOtherTarget } from '../logic';
import type { CheckInSuccess as CheckInSuccessResult } from '../types';
import { StampImpact } from './StampImpact';

export interface CheckInSuccessProps {
  result: CheckInSuccessResult;
  openedFromEventId: string | null;
  /** When the check-in was confirmed (ISO): the date on the stamp. */
  at: string;
  onDone: () => void;
}

/** After a check-in: the stamp, what it earned (XP and tokens) and what it unlocked. */
export function CheckInSuccess({ result, openedFromEventId, at, onDone }: CheckInSuccessProps) {
  const { t } = useTranslation();
  const { spacing, motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const rewardsOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const place = result.eventTitle ?? result.venue.name;

  useEffect(() => {
    if (reduceMotion) return;
    rewardsOpacity.set(
      withDelay(motion.rewardsDelay, withTiming(1, { duration: motion.durationBase })),
    );
  }, [reduceMotion, rewardsOpacity, motion.rewardsDelay, motion.durationBase]);

  const rewardsStyle = useAnimatedStyle(() => ({ opacity: rewardsOpacity.get() }));

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={[styles.center, { gap: spacing.xl }]}>
        <StampImpact shortName={result.venue.shortName} venueName={result.venue.name} at={at} />
        <View style={[styles.text, { gap: spacing.xs }]}>
          <Text variant="display" align="center">
            {t('checkIn.success.title')}
          </Text>
          <Text variant="body" color="textSecondary" align="center">
            {isOtherTarget(result, openedFromEventId)
              ? t('checkIn.success.otherTarget', { place })
              : t('checkIn.success.place', { place })}
          </Text>
        </View>
        <Animated.View style={[styles.text, { gap: spacing.xs }, rewardsStyle]}>
          <Text
            variant="heading"
            align="center"
            style={styles.tabular}
            accessibilityLiveRegion="polite"
          >
            {t('checkIn.success.rewards', { xp: result.xpEarned, count: result.tokensEarned })}
          </Text>
          {isLevelUp(result) ? (
            <Text variant="body" align="center">
              {t('checkIn.success.levelUp', { name: t(levelKey(result.level)) })}
            </Text>
          ) : null}
          {result.completedQuests.map((quest) => (
            <Text key={quest.id} variant="body" align="center">
              {t('checkIn.success.questDone', { title: quest.title })}
            </Text>
          ))}
        </Animated.View>
      </View>
      <View style={{ paddingBottom: spacing.md }}>
        <Button fullWidth label={t('checkIn.success.done')} onPress={onDone} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { alignItems: 'center' },
  tabular: { fontVariant: ['tabular-nums'] },
});
