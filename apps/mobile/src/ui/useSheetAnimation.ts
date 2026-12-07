import { useCallback, useEffect, useState } from 'react';
import { Dimensions, type LayoutChangeEvent } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme } from '@/theme';

/** Drag further than this share of the sheet height (or flick faster) to dismiss. */
const DISMISS_DISTANCE_RATIO = 0.25;
const DISMISS_VELOCITY = 800;
/** Downward travel before the pan activates, so taps inside the sheet still work. */
const ACTIVATION_OFFSET = 8;

interface Options {
  visible: boolean;
  onClose: () => void;
  onOpened: () => void;
}

/**
 * Open/close animation and drag-to-dismiss for Sheet. Shared values use `.get()`/`.set()`
 * so the React Compiler can reason about them.
 */
export function useSheetAnimation({ visible, onClose, onOpened }: Options) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const offscreen = Dimensions.get('window').height;
  const height = useSharedValue(offscreen);
  const translateY = useSharedValue(offscreen);
  const measured = useSharedValue(false);

  // Stay mounted while the close animation runs; mount immediately when opened.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  const animateTo = useCallback(
    (to: number, done?: () => void) => {
      'worklet';
      const callback = (finished?: boolean) => {
        'worklet';
        if (finished && done) scheduleOnRN(done);
      };
      translateY.set(
        reduceMotion
          ? withTiming(to, { duration: 0 }, callback)
          : withSpring(to, motion.spring, callback),
      );
    },
    [motion.spring, reduceMotion, translateY],
  );

  const unmount = useCallback(() => {
    measured.set(false);
    height.set(offscreen);
    translateY.set(offscreen);
    setMounted(false);
  }, [height, measured, offscreen, translateY]);

  useEffect(() => {
    if (!visible && mounted) animateTo(height.get(), unmount);
  }, [visible, mounted, animateTo, height, unmount]);

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const sheetHeight = event.nativeEvent.layout.height;
      height.set(sheetHeight);
      // First layout after opening: start below the screen edge and slide up.
      if (!measured.get() && visible) {
        measured.set(true);
        translateY.set(sheetHeight);
        animateTo(0, onOpened);
      }
    },
    [animateTo, height, measured, onOpened, translateY, visible],
  );

  const pan = usePanGesture({
    activeOffsetY: ACTIVATION_OFFSET,
    failOffsetX: [-ACTIVATION_OFFSET * 2, ACTIVATION_OFFSET * 2],
    onUpdate: (event) => {
      'worklet';
      translateY.set(Math.max(0, event.translationY));
    },
    onDeactivate: (event) => {
      'worklet';
      const far = event.translationY > height.get() * DISMISS_DISTANCE_RATIO;
      if (far || event.velocityY > DISMISS_VELOCITY) scheduleOnRN(onClose);
      else animateTo(0);
    },
  });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.get() }] }));
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateY.get(), [0, height.get()], [1, 0], 'clamp'),
  }));

  return { mounted, pan, onLayout, sheetStyle, backdropStyle };
}
