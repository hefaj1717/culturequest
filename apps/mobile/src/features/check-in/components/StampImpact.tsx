import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { formatDayMonth } from '@/lib/format';
import { useTheme } from '@/theme';
import { Text } from '@/ui';

export interface StampImpactProps {
  shortName: string;
  venueName: string;
  /** ISO; the date printed on the stamp. */
  at: string;
}

/**
 * The one animation of the check-in (about a second): the passport stamp comes down, presses
 * into the page with a success vibration and stays slightly tilted, like a real one. With
 * "reduce motion" it is simply there, and the vibration still comes.
 */
export function StampImpact({ shortName, venueName, at }: StampImpactProps) {
  const { t, i18n } = useTranslation();
  const { colors, spacing, radius, sizes, motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const { stamp } = motion;
  const fall = useSharedValue(reduceMotion ? 1 : 0);
  const press = useSharedValue(1);

  useEffect(() => {
    const impactMs = reduceMotion ? 0 : stamp.delay + stamp.fall;
    if (!reduceMotion) {
      fall.set(
        withDelay(
          stamp.delay,
          withTiming(1, { duration: stamp.fall, easing: Easing.in(Easing.quad) }),
        ),
      );
      press.set(
        withDelay(
          impactMs,
          withSequence(
            withTiming(stamp.pressScale, { duration: stamp.press / 2 }),
            withTiming(1, { duration: stamp.press / 2, easing: Easing.out(Easing.quad) }),
          ),
        ),
      );
    }
    const timer = setTimeout(() => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, impactMs);
    return () => clearTimeout(timer);
  }, [fall, press, reduceMotion, stamp]);

  const animated = useAnimatedStyle(() => {
    const progress = fall.get();
    const scale = stamp.fromScale + (1 - stamp.fromScale) * progress;
    const rotate = stamp.fromRotate + (stamp.restRotate - stamp.fromRotate) * progress;
    return {
      opacity: progress,
      transform: [{ scale: scale * press.get() }, { rotate: `${rotate}deg` }],
    };
  });

  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('checkIn.success.stampLabel', { place: venueName })}
      style={[
        styles.stamp,
        {
          width: sizes.stampLarge,
          height: sizes.stampLarge,
          borderRadius: radius.pill,
          borderWidth: sizes.stampLargeBorder,
          borderColor: colors.primary,
          backgroundColor: colors.surfaceAlt,
          padding: spacing.sm,
          gap: spacing.xxs,
        },
        animated,
      ]}
    >
      <Text variant="heading" align="center" numberOfLines={2}>
        {shortName}
      </Text>
      <Text variant="caption" color="textSecondary" align="center">
        {formatDayMonth(new Date(at), i18n.language)}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stamp: { alignItems: 'center', justifyContent: 'center' },
});
