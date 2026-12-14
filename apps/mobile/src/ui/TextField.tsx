import { useState, type ComponentRef, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { fieldMaxFontSizeMultiplier, useTheme } from '@/theme';

import { Text } from './Text';
import {
  isPasswordKind,
  fieldTextStyle,
  textFieldKinds,
  type TextFieldKind,
} from './textFieldKinds';

export interface TextFieldProps extends Omit<
  TextInputProps,
  'style' | 'placeholderTextColor' | 'secureTextEntry'
> {
  ref?: Ref<ComponentRef<typeof TextInput>>;
  label: string;
  /** Already translated. Replaces the hint and turns the border red. */
  error?: string;
  hint?: string;
  /**
   * Keyboard, autofill and spell-check preset. `password` / `newPassword` hide the text behind
   * a "Pokaż" / "Ukryj" word button; `otp` shows large tabular digits. Default: plain text.
   */
  kind?: TextFieldKind;
}

export function TextField({
  ref,
  label,
  error,
  hint,
  kind = 'text',
  ...inputProps
}: TextFieldProps) {
  const { colors, sizes, spacing, radius, typography } = useTheme();
  const { t } = useTranslation();
  const [revealed, setRevealed] = useState(false);
  const note = error ?? hint;
  const password = isPasswordKind(kind);
  const code = kind === 'otp';

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="secondary" color="text">
        {label}
      </Text>
      <View
        style={[
          styles.row,
          {
            minHeight: sizes.fieldHeight,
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
          maxFontSizeMultiplier={fieldMaxFontSizeMultiplier}
          secureTextEntry={password && !revealed}
          {...textFieldKinds[kind]}
          {...inputProps}
          style={[
            styles.input,
            fieldTextStyle(code ? typography.heading : typography.body),
            code ? styles.code : null,
            { color: colors.text, paddingVertical: spacing.sm, paddingRight: spacing.sm },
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
  /** Fills the field's height; iOS and Android then centre the text natively. */
  input: { flex: 1, alignSelf: 'stretch' },
  code: { fontVariant: ['tabular-nums'] },
  reveal: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
});
