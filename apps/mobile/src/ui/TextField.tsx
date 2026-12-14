import { useState, type ComponentRef, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { maxFontSizeMultiplier, useTheme } from '@/theme';

import { Text } from './Text';

export interface TextFieldProps extends Omit<
  TextInputProps,
  'style' | 'placeholderTextColor' | 'secureTextEntry'
> {
  ref?: Ref<ComponentRef<typeof TextInput>>;
  label: string;
  /** Already translated. Replaces the hint and turns the border red. */
  error?: string;
  hint?: string;
  /** Hidden text with a "Pokaż" / "Ukryj" word button – words over icons. */
  password?: boolean;
  /** Six-digit code: large tabular digits, number pad, SMS / e-mail autofill. */
  code?: boolean;
}

export function TextField({
  ref,
  label,
  error,
  hint,
  password = false,
  code = false,
  ...inputProps
}: TextFieldProps) {
  const { colors, sizes, spacing, radius, typography } = useTheme();
  const { t } = useTranslation();
  const [revealed, setRevealed] = useState(false);
  const note = error ?? hint;

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="secondary" color="text">
        {label}
      </Text>
      <View
        style={[
          styles.row,
          {
            minHeight: sizes.buttonHeight,
            borderRadius: radius.field,
            borderWidth: sizes.hairline,
            borderColor: error ? colors.danger : colors.border,
            backgroundColor: colors.surface,
            paddingLeft: spacing.sm,
          },
        ]}
      >
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={note}
          placeholderTextColor={colors.textMuted}
          maxFontSizeMultiplier={maxFontSizeMultiplier}
          secureTextEntry={password && !revealed}
          autoCorrect={password || code ? false : inputProps.autoCorrect}
          {...(code
            ? {
                keyboardType: 'number-pad' as const,
                textContentType: 'oneTimeCode' as const,
                autoComplete: 'one-time-code' as const,
                maxLength: 6,
              }
            : null)}
          {...inputProps}
          style={[
            styles.input,
            code ? [typography.heading, styles.code] : typography.body,
            { color: colors.text, paddingVertical: spacing.xs, paddingRight: spacing.sm },
          ]}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? t('form.hidePassword') : t('form.showPassword')}
            onPress={() => setRevealed((value) => !value)}
            style={[styles.reveal, { minWidth: sizes.hitTarget, paddingHorizontal: spacing.sm }]}
          >
            <Text variant="label" color="primary">
              {revealed ? t('form.hide') : t('form.show')}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {note ? (
        <Text variant="secondary" color={error ? 'danger' : 'textSecondary'}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1 },
  code: { fontVariant: ['tabular-nums'] },
  reveal: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
});
