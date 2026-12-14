/**
 * Minimal Reanimated stand-in for Jest. Reanimated 4's own mock needs a worklet runtime or
 * react-native-web, neither of which exists under jest-expo. Animations resolve instantly.
 * Extend when a component starts using another API.
 */
import { forwardRef, type ComponentProps, type ComponentRef } from 'react';
import { View } from 'react-native';

type Shared<T> = { value: T; get: () => T; set: (next: T) => void };

export function useSharedValue<T>(initial: T): Shared<T> {
  const holder: Shared<T> = {
    value: initial,
    get: () => holder.value,
    set: (next) => {
      holder.value = next;
    },
  };
  return holder;
}

const finish =
  <T,>(to: T, ...rest: unknown[]) =>
  (): T => {
    const callback = rest.find((arg) => typeof arg === 'function') as
      ((done: boolean) => void) | undefined;
    callback?.(true);
    return to;
  };

export const withTiming = <T,>(to: T, ...rest: unknown[]): T => finish(to, ...rest)();
export const withSpring = withTiming;
export const withRepeat = <T,>(animation: T): T => animation;
export const withDelay = <T,>(_delayMs: number, animation: T): T => animation;
export const withSequence = <T,>(...animations: T[]): T => animations[animations.length - 1] as T;
export const cancelAnimation = (): void => undefined;
export const useAnimatedStyle = <T,>(factory: () => T): T => factory();
export const useReducedMotion = (): boolean => false;
// Used by react-native-gesture-handler (Pressable in the filter sheet).
export const isSharedValue = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && 'get' in value && 'set' in value;

export function interpolate(value: number, input: number[], output: number[]): number {
  const [i0 = 0, i1 = 1] = input;
  const [o0 = 0, o1 = 1] = output;
  if (i1 === i0) return o0;
  const t = Math.min(1, Math.max(0, (value - i0) / (i1 - i0)));
  return o0 + (o1 - o0) * t;
}

const identity = (t: number) => t;
export const Easing = {
  linear: identity,
  ease: identity,
  inOut: () => identity,
  in: () => identity,
  out: () => identity,
};

const AnimatedView = forwardRef<ComponentRef<typeof View>, ComponentProps<typeof View>>(
  (props, ref) => <View ref={ref} {...props} />,
);
AnimatedView.displayName = 'Animated.View';

// react-native-gesture-handler wraps its detector with this at import time.
export const createAnimatedComponent = <T,>(component: T): T => component;

const Animated = { View: AnimatedView, createAnimatedComponent };
export default Animated;
