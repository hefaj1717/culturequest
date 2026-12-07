import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useMockApi, type MockMode } from '@/lib/mockApi';
import { useTheme } from '@/theme';
import { Chip, Text } from '@/ui';

const OPTIONS: { value: MockMode; labelKey: `dev.mock${'Data' | 'Empty' | 'Error' | 'Slow'}` }[] = [
  { value: 'data', labelKey: 'dev.mockData' },
  { value: 'empty', labelKey: 'dev.mockEmpty' },
  { value: 'error', labelKey: 'dev.mockError' },
  { value: 'slow', labelKey: 'dev.mockSlow' },
];

/** Lets you see every screen's loading, empty and error state on the phone. */
export function MockModeSwitcher() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const queryClient = useQueryClient();
  const { mode, setMode } = useMockApi();

  return (
    <View style={{ gap: spacing.xs, paddingTop: spacing.md }}>
      <Text variant="secondary">{t('dev.sectionMock')}</Text>
      <View
        accessibilityRole="radiogroup"
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}
      >
        {OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={t(option.labelKey)}
            selected={mode === option.value}
            onPress={() => {
              setMode(option.value);
              // Drop cached data so every screen refetches in the new state (and shows loading).
              queryClient.resetQueries();
            }}
          />
        ))}
      </View>
      <Text variant="caption">{t('dev.mockHint')}</Text>
    </View>
  );
}
