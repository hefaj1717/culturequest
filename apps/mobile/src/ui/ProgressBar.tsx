import { View } from 'react-native';

import { useTheme } from '@/theme';

export interface ProgressBarProps {
  /** 0–1. Values outside the range are clamped. */
  value: number;
  /** Spoken by screen readers, e.g. "2 z 4 miejsc". */
  accessibilityLabel: string;
}

/** Thin progress line. Uses `primary`, never the accent – progress is not "happening now". */
export function ProgressBar({ value, accessibilityLabel }: ProgressBarProps) {
  const { colors, sizes, radius } = useTheme();
  const clamped = Math.min(1, Math.max(0, value));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{
        height: sizes.progressHeight,
        borderRadius: radius.pill,
        backgroundColor: colors.border,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${clamped * 100}%`,
          height: '100%',
          borderRadius: radius.pill,
          backgroundColor: colors.primary,
        }}
      />
    </View>
  );
}
