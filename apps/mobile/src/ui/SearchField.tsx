import { MagnifyingGlassIcon } from 'phosphor-react-native/src/icons/MagnifyingGlass';
import { XIcon } from 'phosphor-react-native/src/icons/X';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { fieldMaxFontSizeMultiplier, useTheme } from '@/theme';

import { fieldTextStyle, textFieldKinds } from './textFieldKinds';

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
          minHeight: sizes.fieldHeight,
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
        {...textFieldKinds.search}
        clearButtonMode="never"
        maxFontSizeMultiplier={fieldMaxFontSizeMultiplier}
        style={[
          styles.input,
          fieldTextStyle(typography.body),
          { color: colors.text, paddingVertical: spacing.sm },
        ]}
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
  /** Fills the field's height; iOS and Android then centre the text natively. */
  input: { flex: 1, alignSelf: 'stretch' },
  clear: { alignItems: 'center', justifyContent: 'center' },
});
