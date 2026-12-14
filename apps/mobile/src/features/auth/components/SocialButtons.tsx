import * as AppleAuthentication from 'expo-apple-authentication';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button } from '@/ui';

import { readSocialFlags, visibleSocialProviders, type Os } from '../config';
import { useSocialSignIn } from '../hooks';
import { FormError } from './FormError';

/** Apple (native, iOS) and Google (browser). Hidden by flags until the providers exist. */
export function SocialButtons() {
  const { t } = useTranslation();
  const { spacing, radius, sizes, scheme } = useTheme();
  const social = useSocialSignIn();
  const visible = visibleSocialProviders(readSocialFlags(), Platform.OS as Os);
  if (!visible.apple && !visible.google) return null;

  return (
    <View style={{ gap: spacing.sm }}>
      {visible.apple ? (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={
            scheme === 'dark'
              ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
              : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
          }
          cornerRadius={radius.button}
          style={{ height: sizes.buttonHeight }}
          onPress={() => social.mutate('apple')}
        />
      ) : null}
      {visible.google ? (
        <Button
          fullWidth
          variant="outline"
          label={t('auth.continueWithGoogle')}
          loading={social.isPending && social.variables === 'google'}
          onPress={() => social.mutate('google')}
        />
      ) : null}
      <FormError error={social.error} />
    </View>
  );
}
