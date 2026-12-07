import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Button, Chip, Sheet } from '@/ui';

import { EVENT_CATEGORIES, type EventCategory } from '../types';

interface CategorySheetProps {
  visible: boolean;
  selected: EventCategory[];
  /** How many events the draft selection would show – updates the button as you tap. */
  countFor: (categories: EventCategory[]) => number;
  onApply: (categories: EventCategory[]) => void;
  onClose: () => void;
}

export function CategorySheet({
  visible,
  selected,
  countFor,
  onApply,
  onClose,
}: CategorySheetProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const [draft, setDraft] = useState<EventCategory[]>(selected);
  const [wasVisible, setWasVisible] = useState(visible);

  // Each opening starts from what is applied, not from an abandoned draft
  // (state adjusted during render – https://react.dev/learn/you-might-not-need-an-effect).
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setDraft(selected);
  }

  const toggle = (category: EventCategory) =>
    setDraft((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category],
    );

  return (
    <Sheet visible={visible} onClose={onClose} title={t('discover.categoriesTitle')}>
      <View style={{ gap: spacing.xl }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
          {EVENT_CATEGORIES.map((category) => (
            <Chip
              key={category}
              label={t(`events.categories.${category}`)}
              selected={draft.includes(category)}
              onPress={() => toggle(category)}
            />
          ))}
        </View>
        <Button
          variant="primary"
          fullWidth
          label={t('discover.showResults', { count: countFor(draft) })}
          onPress={() => onApply(draft)}
        />
      </View>
    </Sheet>
  );
}
