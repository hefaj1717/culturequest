import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

export interface ListItemProps {
  title: string;
  subtitle?: string;
  /** Shown inline before the subtitle, e.g. the "Trwa" indicator. */
  subtitlePrefix?: ReactNode;
  /** Optional third line: one short sentence ("Za darmo · +50 XP"). */
  meta?: string;
  /** Leading element, e.g. a small thumbnail. Not an icon – words over icons. */
  leading?: ReactNode;
  /** Trailing element, e.g. a time or a short status in words. */
  trailing?: ReactNode;
  onPress?: () => void;
  /** 1 px line under the row – sections are separated by lines, not cards. */
  divider?: boolean;
  accessibilityLabel?: string;
}

export function ListItem({
  title,
  subtitle,
  subtitlePrefix,
  meta,
  leading,
  trailing,
  onPress,
  divider = true,
  accessibilityLabel,
}: ListItemProps) {
  const { colors, spacing, sizes, motion } = useTheme();

  const content = (
    <>
      {leading}
      <View style={styles.texts}>
        <Text variant="itemTitle" numberOfLines={2}>
          {title}
        </Text>
        {subtitle || subtitlePrefix ? (
          <View style={[styles.subtitleRow, { gap: spacing.xs }]}>
            {subtitlePrefix}
            {subtitle ? (
              <Text variant="secondary" numberOfLines={2} style={styles.subtitle}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        ) : null}
        {meta ? (
          <Text variant="secondary" numberOfLines={2}>
            {meta}
          </Text>
        ) : null}
      </View>
      {trailing}
    </>
  );

  const rowStyle = {
    minHeight: sizes.listItemMinHeight,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: divider ? sizes.hairline : 0,
    borderBottomColor: colors.border,
  };

  if (!onPress) {
    return (
      <View style={[styles.row, rowStyle]} accessible accessibilityLabel={accessibilityLabel}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, meta].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        rowStyle,
        { opacity: pressed ? motion.pressedOpacity : 1 },
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  texts: { flex: 1 },
  subtitleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  subtitle: { flexShrink: 1 },
});
