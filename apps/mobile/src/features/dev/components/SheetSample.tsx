import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Button, Sheet, Text } from '@/ui';

import { DevSection } from './DevSection';

export function SheetSample() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <DevSection title={t('dev.sectionSheet')}>
      <Button variant="outline" label={t('dev.openSheet')} onPress={() => setOpen(true)} />
      <Sheet visible={open} onClose={() => setOpen(false)} title={t('dev.sheetTitle')}>
        <View style={{ gap: spacing.lg }}>
          <Text variant="body" color="textSecondary">
            {t('dev.sheetBody')}
          </Text>
          <Button
            variant="primary"
            fullWidth
            label={t('dev.sheetApply')}
            onPress={() => setOpen(false)}
          />
        </View>
      </Sheet>
    </DevSection>
  );
}
