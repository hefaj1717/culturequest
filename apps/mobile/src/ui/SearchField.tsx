import { MagnifyingGlassIcon } from 'phosphor-react-native/src/icons/MagnifyingGlass';
import { XIcon } from 'phosphor-react-native/src/icons/X';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { maxFontSizeMultiplier, useTheme } from '@/theme';

export interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}

export function SearchField({ value, onChangeText, placeholder }: SearchFieldProps) {
  const { colors, sizes, spacing, radius, typography } = useTheme();
  const { t } = useTranslation();

  return (
    <View
      style={[
        styles.row,
        {
          minHeight: sizes.buttonHeight,
          borderRadius: radius.field,
          borderWidth: sizes.hairline,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          paddingLeft: spacing.sm,
          gap: spacing.xs,
        },
      ]}
    >
      <MagnifyingGlassIcon size={sizes.iconButton} color={colors.textSecondary} weight="regular" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        clearButtonMode="never"
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        style={[styles.input, typography.body, { color: colors.text, paddingVertical: spacing.xs }]}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.clearSearch')}
          onPress={() => onChangeText('')}
          style={[styles.clear, { width: sizes.hitTarget, height: sizes.hitTarget }]}
        >
          <XIcon size={sizes.iconButton} color={colors.textSecondary} weight="regular" />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1 },
  clear: { alignItems: 'center', justifyContent: 'center' },
});
