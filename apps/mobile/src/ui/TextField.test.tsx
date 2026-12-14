import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text as RNText } from 'react-native';

import { fieldMaxFontSizeMultiplier, sizes, spacing, typography } from '@/theme/tokens';

import { renderWithProviders } from '../../test/renderWithProviders';

import { Sheet } from './Sheet';
import { TextField } from './TextField';
import { fieldTextStyle, textFieldKinds } from './textFieldKinds';

const noop = () => undefined;

describe('TextField kind', () => {
  it('email: no autocorrect, no spell-check squiggles, e-mail keyboard', async () => {
    await render(<TextField label="E-mail" value="" onChangeText={noop} kind="email" />);
    const input = screen.getByLabelText('E-mail');
    expect(input.props.autoCorrect).toBe(false);
    expect(input.props.spellCheck).toBe(false);
    expect(input.props.keyboardType).toBe('email-address');
    expect(input.props.autoCapitalize).toBe('none');
    expect(input.props.textContentType).toBe('emailAddress');
  });

  it('newPassword: hidden text, iOS password rules that match the 10-character minimum', async () => {
    await render(<TextField label="Hasło" value="" onChangeText={noop} kind="newPassword" />);
    const input = screen.getByLabelText('Hasło');
    expect(input.props.secureTextEntry).toBe(true);
    expect(input.props.autoComplete).toBe('new-password');
    expect(input.props.passwordRules).toContain('minlength: 10;');
    expect(input.props.spellCheck).toBe(false);
  });

  it('otp: number pad, one-time-code autofill, six digits', async () => {
    await render(<TextField label="Kod" value="" onChangeText={noop} kind="otp" />);
    const input = screen.getByLabelText('Kod');
    expect(input.props.keyboardType).toBe('number-pad');
    expect(input.props.textContentType).toBe('oneTimeCode');
    expect(input.props.maxLength).toBe(6);
  });

  it('text (default) leaves the platform defaults alone', async () => {
    await render(<TextField label="Opis" value="" onChangeText={noop} />);
    const input = screen.getByLabelText('Opis');
    expect(input.props.autoCorrect).toBeUndefined();
    expect(input.props.secureTextEntry).toBe(false);
  });

  it('fills a field at least 52 pt tall and lets the text grow to 140%', async () => {
    await render(<TextField label="Imię" value="Jagoda" onChangeText={noop} kind="name" />);
    const input = screen.getByLabelText('Imię');
    expect(input.props.maxFontSizeMultiplier).toBe(fieldMaxFontSizeMultiplier);
    expect(input).toHaveStyle({ alignSelf: 'stretch', paddingVertical: spacing.sm });
    expect(input).not.toHaveStyle({ lineHeight: typography.body.lineHeight });
    expect(sizes.fieldHeight).toBe(52);
  });

  it('an explicit prop still wins over the kind preset', async () => {
    await render(
      <TextField label="E-mail" value="" onChangeText={noop} kind="email" autoComplete="off" />,
    );
    expect(screen.getByLabelText('E-mail').props.autoComplete).toBe('off');
  });

  it('every kind except text turns spell-check off', () => {
    for (const [kind, props] of Object.entries(textFieldKinds)) {
      if (kind !== 'text') expect(props.spellCheck).toBe(false);
    }
  });

  it('keeps the body font but drops lineHeight, so iOS does not push the text down', () => {
    const style = fieldTextStyle(typography.body);
    expect(style.includeFontPadding).toBe(false);
    expect(style.textAlignVertical).toBe('center');
    expect(style).not.toHaveProperty('lineHeight');
    expect(style.fontFamily).toBe(typography.body.fontFamily);
    expect(style.fontSize).toBe(typography.body.fontSize);
  });
});

describe('Sheet scrollable', () => {
  it('puts the content in a scroll view that starts at the top', async () => {
    await renderWithProviders(
      <Sheet visible scrollable title="Teatr Stary" onClose={noop}>
        <RNText>Wydarzenie</RNText>
      </Sheet>,
    );
    const body = screen.getByTestId('sheet-body');
    expect(body.props.contentOffset).toBeUndefined();
    expect(body).toContainElement(screen.getByText('Wydarzenie'));
  });

  it('closes with the close button', async () => {
    const onClose = jest.fn();
    await renderWithProviders(
      <Sheet visible scrollable title="Teatr Stary" onClose={onClose}>
        <RNText>Wydarzenie</RNText>
      </Sheet>,
    );
    fireEvent.press(screen.getAllByRole('button', { name: 'Zamknij' }).at(-1)!);
    expect(onClose).toHaveBeenCalled();
  });
});
