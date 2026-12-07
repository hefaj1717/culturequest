import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { useTheme } from '@/theme';
import { Chip } from '@/ui';

import { DevSection } from './DevSection';

const FILTERS = ['dev.chipToday', 'dev.chipWeekend', 'dev.chipFree', 'dev.chipMusic'] as const;

export function ChipSamples() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const [selected, setSelected] = useState<string>(FILTERS[0]);

  return (
    <DevSection title={t('dev.sectionChips')}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.xs }}
      >
        {FILTERS.map((key) => (
          <Chip
            key={key}
            label={t(key)}
            selected={selected === key}
            onPress={() => setSelected(key)}
          />
        ))}
        <Chip label={t('dev.buttonDisabled')} disabled />
      </ScrollView>
    </DevSection>
  );
}
