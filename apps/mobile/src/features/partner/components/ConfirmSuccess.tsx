import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button, Text } from '@/ui';

interface ConfirmSuccessProps {
  rewardTitle: string;
  onNext: () => void;
}

/** The reward name big enough to read across the counter, then "Następny kod". */
export function ConfirmSuccess({ rewardTitle, onNext }: ConfirmSuccessProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  return (
    <View style={[styles.center, { gap: spacing.md }]} accessibilityLiveRegion="polite">
      <Text variant="heading" align="center">
        {t('partner.confirmed')}
      </Text>
      <Text variant="display" align="center">
        {rewardTitle}
      </Text>
      <Text variant="body" color="textSecondary" align="center">
        {t('partner.handOver')}
      </Text>
      <View style={{ alignSelf: 'stretch', marginTop: spacing.lg }}>
        <Button fullWidth label={t('partner.next')} onPress={onNext} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center' } });
