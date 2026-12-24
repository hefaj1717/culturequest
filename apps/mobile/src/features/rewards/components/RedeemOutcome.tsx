import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button, Text } from '@/ui';

type Outcome =
  | { kind: 'confirmed'; title: string; tokenCost: number; onDone: () => void }
  | { kind: 'expired'; onRegenerate: () => void; regenerating: boolean; onClose: () => void }
  | {
      kind: 'failed';
      message: string;
      onRetry: (() => void) | null;
      retrying: boolean;
      onClose: () => void;
    };

/** The end of the code screen: claimed, expired (new code only on tap), or could not start. */
export function RedeemOutcome(props: Outcome) {
  const { t } = useTranslation();
  const { spacing } = useTheme();

  const heading =
    props.kind === 'confirmed'
      ? t('rewards.redeem.confirmed')
      : props.kind === 'expired'
        ? t('rewards.redeem.expired')
        : t('rewards.redeem.failedTitle');
  const lead =
    props.kind === 'confirmed'
      ? t('rewards.redeem.confirmedLead', { title: props.title, count: props.tokenCost })
      : props.kind === 'expired'
        ? t('rewards.redeem.expiredLead')
        : props.message;

  return (
    <View style={[styles.center, { gap: spacing.md }]} accessibilityLiveRegion="polite">
      <Text variant="display" align="center">
        {heading}
      </Text>
      <Text variant="body" color="textSecondary" align="center">
        {lead}
      </Text>
      <View style={{ alignSelf: 'stretch', gap: spacing.xs, marginTop: spacing.md }}>
        {props.kind === 'confirmed' ? (
          <Button fullWidth label={t('rewards.redeem.done')} onPress={props.onDone} />
        ) : props.kind === 'expired' ? (
          <>
            <Button
              fullWidth
              label={t('rewards.redeem.regenerate')}
              loading={props.regenerating}
              onPress={props.onRegenerate}
            />
            <Button
              fullWidth
              variant="text"
              label={t('rewards.redeem.close')}
              onPress={props.onClose}
            />
          </>
        ) : (
          <>
            {props.onRetry ? (
              <Button
                fullWidth
                variant="outline"
                label={t('common.retry')}
                loading={props.retrying}
                onPress={props.onRetry}
              />
            ) : null}
            <Button
              fullWidth
              variant="text"
              label={t('rewards.redeem.close')}
              onPress={props.onClose}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center' } });
