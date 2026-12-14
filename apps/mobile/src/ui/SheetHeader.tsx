import { XIcon } from 'phosphor-react-native/src/icons/X';
import type { RefObject } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme';

import { Text, type TextRef } from './Text';

interface SheetHeaderProps {
  title: string;
  titleRef: RefObject<TextRef | null>;
  onClose: () => void;
}

/** Drag handle, title and close button of a Sheet. */
export function SheetHeader({ title, titleRef, onClose }: SheetHeaderProps) {
  const { colors, radius, spacing, sizes, motion } = useTheme();
  const { t } = useTranslation();
  return (
    <>
      <View
        style={[
          styles.handle,
          {
            width: sizes.sheetHandleWidth,
            height: sizes.sheetHandleHeight,
            borderRadius: radius.pill,
            backgroundColor: colors.border,
            marginVertical: spacing.xs,
          },
        ]}
      />
      <View style={[styles.header, { marginBottom: spacing.md }]}>
        <Text ref={titleRef} variant="heading" style={styles.title}>
          {title}
        </Text>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          hitSlop={spacing.xs}
          style={({ pressed }) => [
            styles.close,
            { width: sizes.hitTarget, height: sizes.hitTarget },
            { opacity: pressed ? motion.pressedOpacity : 1 },
          ]}
        >
          <XIcon size={sizes.iconButton} color={colors.text} weight="regular" />
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  handle: { alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flex: 1 },
  close: { alignItems: 'center', justifyContent: 'center' },
});
