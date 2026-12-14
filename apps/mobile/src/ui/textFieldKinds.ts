import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@culturequest/validation';
import type { TextInputProps, TextStyle } from 'react-native';

/**
 * What a text field holds. Each kind sets the keyboard, autofill and spell-check once,
 * so no screen has to remember that an e-mail must not get a red squiggle.
 */
export type TextFieldKind =
  'text' | 'email' | 'password' | 'newPassword' | 'otp' | 'name' | 'search';

type KindProps = Pick<
  TextInputProps,
  | 'keyboardType'
  | 'autoCapitalize'
  | 'autoCorrect'
  | 'spellCheck'
  | 'autoComplete'
  | 'textContentType'
  | 'passwordRules'
  | 'maxLength'
  | 'returnKeyType'
>;

const noAutocorrect = { autoCorrect: false, spellCheck: false } as const;

export const OTP_LENGTH = 6;

export const textFieldKinds: Record<TextFieldKind, KindProps> = {
  text: {},
  email: {
    ...noAutocorrect,
    keyboardType: 'email-address',
    autoCapitalize: 'none',
    autoComplete: 'email',
    textContentType: 'emailAddress',
  },
  password: {
    ...noAutocorrect,
    autoCapitalize: 'none',
    autoComplete: 'current-password',
    textContentType: 'password',
  },
  newPassword: {
    ...noAutocorrect,
    autoCapitalize: 'none',
    autoComplete: 'new-password',
    textContentType: 'newPassword',
    // iOS strong-password generator: same limits as passwordSchema.
    passwordRules: `minlength: ${PASSWORD_MIN_LENGTH}; maxlength: ${PASSWORD_MAX_LENGTH};`,
  },
  otp: {
    ...noAutocorrect,
    keyboardType: 'number-pad',
    autoComplete: 'one-time-code',
    textContentType: 'oneTimeCode',
    maxLength: OTP_LENGTH,
  },
  name: {
    ...noAutocorrect,
    autoCapitalize: 'words',
    autoComplete: 'given-name',
    textContentType: 'givenName',
  },
  search: {
    ...noAutocorrect,
    autoCapitalize: 'none',
    returnKeyType: 'search',
  },
};

export function isPasswordKind(kind: TextFieldKind): boolean {
  return kind === 'password' || kind === 'newPassword';
}

/**
 * Text style for a single-line input: the body font of the form, centred vertically.
 * - no `lineHeight`: on iOS a line height taller than the font pushes the text down and clips
 *   descenders (ą, ę, g, j, y); the label and error message keep theirs,
 * - Android: no extra font padding, text centred in the field.
 */
export function fieldTextStyle({ lineHeight, ...style }: TextStyle): TextStyle {
  void lineHeight;
  return { ...style, includeFontPadding: false, textAlignVertical: 'center' };
}
