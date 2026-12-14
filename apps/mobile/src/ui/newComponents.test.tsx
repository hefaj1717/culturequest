import { fireEvent, render, screen } from '@testing-library/react-native';
import { BellIcon } from 'phosphor-react-native/src/icons/Bell';

import { colors, sizes } from '@/theme/tokens';

import { Avatar, initials } from './Avatar';
import { Chip } from './Chip';
import { IconButton } from './IconButton';
import { LiveIndicator } from './LiveIndicator';
import { ProgressBar } from './ProgressBar';
import { SearchField } from './SearchField';
import { SectionHeader } from './SectionHeader';
import { SegmentedControl } from './SegmentedControl';

describe('initials', () => {
  it('takes the first letters of up to two words, keeping Polish letters', () => {
    expect(initials('Tomek Wiśniewski')).toBe('TW');
    expect(initials('  łucja  ')).toBe('Ł');
    expect(initials('Anna Maria Nowak')).toBe('AM');
  });
});

describe('Avatar', () => {
  it('is a 64 pt circle with a 1 px outline, so it reads on the light background', async () => {
    await render(<Avatar name="Tomek Wiśniewski" />);
    expect(screen.getByTestId('avatar', { includeHiddenElements: true })).toHaveStyle({
      width: 64,
      height: 64,
      borderWidth: sizes.hairline,
      borderColor: colors.light.border,
    });
    expect(screen.getByText('TW', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('ProgressBar', () => {
  it('exposes a clamped percentage to screen readers', async () => {
    await render(<ProgressBar value={1.4} accessibilityLabel="2 z 4 miejsc" />);
    expect(screen.getByLabelText('2 z 4 miejsc')).toHaveAccessibilityValue({ now: 100 });
  });
});

describe('SegmentedControl', () => {
  it('marks the selected tab and reports presses', async () => {
    const onChange = jest.fn();
    await render(
      <SegmentedControl
        accessibilityLabel="Widok"
        value="list"
        onChange={onChange}
        options={[
          { value: 'list', label: 'Lista' },
          { value: 'map', label: 'Mapa' },
        ]}
      />,
    );
    expect(screen.getByRole('tab', { name: 'Lista' })).toBeSelected();
    fireEvent.press(screen.getByRole('tab', { name: 'Mapa' }));
    expect(onChange).toHaveBeenCalledWith('map');
  });
});

describe('SearchField', () => {
  it('shows a clear button only when there is text', async () => {
    const onChangeText = jest.fn();
    const { rerender } = await render(
      <SearchField value="" onChangeText={onChangeText} placeholder="Szukaj" />,
    );
    expect(screen.queryByRole('button', { name: 'Wyczyść wyszukiwanie' })).toBeNull();

    await rerender(<SearchField value="CSK" onChangeText={onChangeText} placeholder="Szukaj" />);
    fireEvent.press(screen.getByRole('button', { name: 'Wyczyść wyszukiwanie' }));
    expect(onChangeText).toHaveBeenCalledWith('');
  });
});

describe('small pieces', () => {
  it('LiveIndicator says "Trwa"', async () => {
    await render(<LiveIndicator />);
    expect(screen.getByText('Trwa')).toBeOnTheScreen();
  });

  it('SectionHeader renders a header and an optional link', async () => {
    const onPress = jest.fn();
    await render(<SectionHeader title="Dziś i jutro" action={{ label: 'Wszystkie', onPress }} />);
    expect(screen.getByRole('header', { name: 'Dziś i jutro' })).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Wszystkie' }));
    expect(onPress).toHaveBeenCalled();
  });

  it('IconButton needs a label and calls back', async () => {
    const onPress = jest.fn();
    await render(
      <IconButton icon={BellIcon} accessibilityLabel="Powiadomienia" onPress={onPress} badge />,
    );
    fireEvent.press(screen.getByRole('button', { name: 'Powiadomienia' }));
    expect(onPress).toHaveBeenCalled();
  });
});

describe('Chip', () => {
  it('outlines the selected chip in primary without a fill', async () => {
    await render(<Chip label="Dziś" selected />);
    expect(screen.getByRole('button', { name: 'Dziś' })).toHaveStyle({
      borderWidth: sizes.chipSelectedBorder,
      borderColor: colors.light.primary,
      backgroundColor: 'transparent',
    });
    expect(screen.getByText('Dziś')).toHaveStyle({ color: colors.light.primary });
  });

  it('keeps an unselected chip quiet: hairline border, secondary text', async () => {
    await render(<Chip label="Za darmo" />);
    expect(screen.getByRole('button', { name: 'Za darmo' })).toHaveStyle({
      borderWidth: sizes.hairline,
      borderColor: colors.light.border,
      backgroundColor: 'transparent',
    });
    expect(screen.getByText('Za darmo')).toHaveStyle({ color: colors.light.textSecondary });
  });
});
