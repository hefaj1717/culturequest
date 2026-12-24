import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { ArrowLeftIcon } from 'phosphor-react-native/src/icons/ArrowLeft';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, TextInput, View } from 'react-native';

import { useIsOnline } from '@/lib/network';
import { useTheme } from '@/theme';
import {
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  Screen,
  Skeleton,
  Text,
  TextField,
} from '@/ui';

import { ConfirmSuccess } from './components/ConfirmSuccess';
import { useConfirmCode, useIsPartner } from './hooks';
import { isCompleteCode, normalizeCode } from './logic';

/**
 * Temporary partner screen (stage 7) until the web panel (stage 9): the barista types the
 * student's 6 digits. The database checks the partner role and the organization of the reward.
 */
export function PartnerConfirmScreen() {
  const { t } = useTranslation();
  const { spacing, sizes, typography } = useTheme();
  const online = useIsOnline();
  const partner = useIsPartner();
  const confirm = useConfirmCode();
  const [code, setCode] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  const result = confirm.data;
  const succeeded = result?.ok === true;
  useEffect(() => {
    if (!result) return;
    if (result.ok) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      AccessibilityInfo.announceForAccessibility(t('partner.confirmed'));
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [result, t]);

  const submit = () => {
    if (!isCompleteCode(code)) return;
    confirm.confirm(code);
  };
  const next = () => {
    confirm.reset();
    setCode('');
    setTimeout(() => input.current?.focus(), 0);
  };

  const errorText =
    result && !result.ok
      ? t(`partner.error.${result.reason}`, { title: result.rewardTitle ?? '' })
      : !online
        ? t('partner.error.offline')
        : undefined;

  return (
    <Screen scroll>
      <View style={{ flexDirection: 'row', marginBottom: spacing.md }}>
        <IconButton
          icon={ArrowLeftIcon}
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
        />
      </View>
      {partner.isPending ? (
        <View accessible accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
          <Skeleton width="70%" height={typography.display.lineHeight} />
          <Skeleton height={sizes.fieldHeight} radius="field" />
        </View>
      ) : partner.isError ? (
        <ErrorState onRetry={() => void partner.refetch()} retrying={partner.isFetching} />
      ) : !partner.data ? (
        <EmptyState message={t('partner.notPartner')} />
      ) : succeeded ? (
        <ConfirmSuccess rewardTitle={result.rewardTitle} onNext={next} />
      ) : (
        <View style={{ gap: spacing.lg }}>
          <View style={{ gap: spacing.xs }}>
            <Text variant="display" accessibilityRole="header">
              {t('partner.title')}
            </Text>
            <Text variant="body" color="textSecondary">
              {t('partner.lead')}
            </Text>
          </View>
          <TextField
            ref={input}
            kind="otp"
            autoFocus
            label={t('partner.codeLabel')}
            value={code}
            maxLength={CODE_INPUT_MAX}
            error={errorText}
            onChangeText={(value) => {
              if (confirm.data && !confirm.data.ok) confirm.reset();
              setCode(normalizeCode(value));
            }}
            onSubmitEditing={submit}
            returnKeyType="done"
          />
          <Button
            fullWidth
            label={t('partner.confirm')}
            loading={confirm.isPending}
            disabled={!isCompleteCode(code) || !online}
            onPress={submit}
          />
        </View>
      )}
    </Screen>
  );
}

/** Room for a pasted QR payload (`cqr1.` + 6 digits); `normalizeCode` keeps only the digits. */
const CODE_INPUT_MAX = 11;
