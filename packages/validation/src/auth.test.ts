import {
  firstNameFormSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  studentEmailSchema,
  verifyEmailSchema,
} from './auth';

function firstError(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.success ? null : result.error?.issues[0]?.message;
}

describe('signUpSchema', () => {
  const valid = { email: ' Ola@UMCS.pl ', password: 'dlugiehaslo', ageConfirmed: true };

  it('accepts a valid form and normalises the e-mail', () => {
    expect(signUpSchema.parse(valid)).toEqual({ ...valid, email: 'ola@umcs.pl' });
  });

  it('needs at least 10 characters of password', () => {
    expect(firstError(signUpSchema.safeParse({ ...valid, password: 'krotkie12' }))).toBe(
      'validation.passwordTooShort',
    );
  });

  it('rejects passwords bcrypt would cut', () => {
    expect(firstError(signUpSchema.safeParse({ ...valid, password: 'a'.repeat(73) }))).toBe(
      'validation.passwordTooLong',
    );
  });

  it('needs the 16+ declaration', () => {
    expect(firstError(signUpSchema.safeParse({ ...valid, ageConfirmed: false }))).toBe(
      'validation.ageRequired',
    );
  });

  it('explains an empty and a malformed e-mail differently', () => {
    expect(firstError(signUpSchema.safeParse({ ...valid, email: '  ' }))).toBe(
      'validation.emailRequired',
    );
    expect(firstError(signUpSchema.safeParse({ ...valid, email: 'ola@' }))).toBe(
      'validation.emailInvalid',
    );
  });
});

describe('other forms', () => {
  it('sign-in only needs some password (old accounts may have shorter ones)', () => {
    expect(signInSchema.safeParse({ email: 'a@b.pl', password: 'x' }).success).toBe(true);
    expect(firstError(signInSchema.safeParse({ email: 'a@b.pl', password: '' }))).toBe(
      'validation.passwordRequired',
    );
  });

  it('codes are exactly six digits', () => {
    expect(verifyEmailSchema.parse({ code: ' 042137 ' })).toEqual({ code: '042137' });
    for (const code of ['12345', '1234567', '12a456']) {
      expect(firstError(verifyEmailSchema.safeParse({ code }))).toBe('validation.codeInvalid');
    }
  });

  it('reset needs a code and a strong password', () => {
    expect(resetPasswordSchema.safeParse({ code: '123456', password: 'nowehaslo1' }).success).toBe(
      true,
    );
    expect(firstError(resetPasswordSchema.safeParse({ code: '123456', password: 'x' }))).toBe(
      'validation.passwordTooShort',
    );
  });

  it('first name is trimmed and limited to 50 characters', () => {
    expect(firstNameFormSchema.parse({ firstName: '  Łucja ' })).toEqual({ firstName: 'Łucja' });
    expect(firstError(firstNameFormSchema.safeParse({ firstName: '   ' }))).toBe(
      'validation.firstNameRequired',
    );
    expect(firstError(firstNameFormSchema.safeParse({ firstName: 'a'.repeat(51) }))).toBe(
      'validation.firstNameTooLong',
    );
  });

  it('student e-mail is normalised', () => {
    expect(studentEmailSchema.parse({ studentEmail: 'Jan@UMCS.pl' })).toEqual({
      studentEmail: 'jan@umcs.pl',
    });
  });
});

describe('signInSchema', () => {
  it('trims and lower-cases an autofilled e-mail, so "Student@… " still signs in', () => {
    const parsed = signInSchema.parse({ email: ' Student@UMCS.edu.pl ', password: 'x' });
    expect(parsed.email).toBe('student@umcs.edu.pl');
  });
});
