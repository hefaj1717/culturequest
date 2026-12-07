import { useEffect } from 'react';
import type { DimensionValue, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useTheme, type Theme } from '@/theme';

export interface SkeletonProps {
  /** Match the real content's size so nothing jumps when data arrives. */
  width?: DimensionValue;
  height?: DimensionValue;
  /** Alternative to `height` for media placeholders. */
  aspectRatio?: number;
  radius?: keyof Theme['radius'] | 'none';
  style?: StyleProp<ViewStyle>;
}

const PULSE_DURATION = 900;

/**
 * Placeholder block. Hidden from screen readers – wrap a group of skeletons in a view with
 * `accessibilityLabel={t('common.loading')}`.
 */
export function Skeleton({
  width = '100%',
  height,
  aspectRatio,
  radius = 'field',
  style,
}: SkeletonProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { from, to } = theme.motion.skeletonOpacity;
  const opacity = useSharedValue<number>(from);

  useEffect(() => {
    if (reduceMotion) {
      opacity.set(from);
      return;
    }
    opacity.set(
      withRepeat(
        withTiming(to, { duration: PULSE_DURATION, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      ),
    );
    return () => cancelAnimation(opacity);
  }, [reduceMotion, opacity, from, to]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width,
          height,
          aspectRatio,
          borderRadius: radius === 'none' ? 0 : theme.radius[radius],
          backgroundColor: theme.colors.surfaceAlt,
        },
        animated,
        style,
      ]}
    />
  );
}
