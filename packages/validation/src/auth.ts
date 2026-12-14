import { z } from 'zod';

/**
 * Sign-up, sign-in and onboarding forms. Error messages are translation keys
 * (`validation.*` in packages/i18n), so the app and the panel show them in PL or EN.
 * The server enforces the same rules (Supabase Auth: password length; Postgres: name length).
 */

/** Every message the schemas can produce; each has a PL and EN translation. */
export const VALIDATION_MESSAGES = [
  'validation.emailRequired',
  'validation.emailInvalid',
  'validation.passwordRequired',
  'validation.passwordTooShort',
  'validation.passwordTooLong',
  'validation.codeInvalid',
  'validation.firstNameRequired',
  'validation.firstNameTooLong',
  'validation.ageRequired',
] as const;
export type ValidationMessage = (typeof VALIDATION_MESSAGES)[number];

export function isValidationMessage(value: unknown): value is ValidationMessage {
  return VALIDATION_MESSAGES.some((message) => message === value);
}

export const PASSWORD_MIN_LENGTH = 10;
/** bcrypt ignores everything after 72 bytes. */
export const PASSWORD_MAX_LENGTH = 72;
export const FIRST_NAME_MAX_LENGTH = 50;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'validation.emailRequired')
  .pipe(z.email('validation.emailInvalid'));

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, 'validation.passwordTooShort')
  .max(PASSWORD_MAX_LENGTH, 'validation.passwordTooLong');

export const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'validation.codeInvalid');

export const firstNameSchema = z
  .string()
  .trim()
  .min(1, 'validation.firstNameRequired')
  .max(FIRST_NAME_MAX_LENGTH, 'validation.firstNameTooLong');

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'validation.passwordRequired'),
});
export type SignInInput = z.infer<typeof signInSchema>;

export const signUpSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  /** Declaration "Mam ukończone 16 lat" – in Poland younger users need a parent's consent. */
  ageConfirmed: z.boolean().refine((value) => value, 'validation.ageRequired'),
});
export type SignUpInput = z.infer<typeof signUpSchema>;

export const verifyEmailSchema = z.object({ code: otpCodeSchema });
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

export const forgotPasswordSchema = z.object({ email: emailSchema });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({ code: otpCodeSchema, password: passwordSchema });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const firstNameFormSchema = z.object({ firstName: firstNameSchema });
export type FirstNameInput = z.infer<typeof firstNameFormSchema>;

export const studentEmailSchema = z.object({ studentEmail: emailSchema });
export type StudentEmailInput = z.infer<typeof studentEmailSchema>;
