import { fireEvent, render, screen } from '@testing-library/react-native';
import { BellIcon } from 'phosphor-react-native/src/icons/Bell';

import { initials } from './Avatar';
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
