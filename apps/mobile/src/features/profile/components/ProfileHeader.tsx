import { GearSixIcon } from 'phosphor-react-native/src/icons/GearSix';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Avatar, IconButton, Text } from '@/ui';

import { levelKey } from '../logic';
import type { MyProfile } from '../types';

interface ProfileHeaderProps {
  profile: MyProfile;
  onSettings: () => void;
}

export function ProfileHeader({ profile, onSettings }: ProfileHeaderProps) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(' ');

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={[styles.topRow, { gap: spacing.md }]}>
        <Avatar name={fullName} uri={profile.avatar_url} />
        <IconButton
          icon={GearSixIcon}
          accessibilityLabel={t('profile.settings')}
          onPress={onSettings}
        />
      </View>
      <View style={{ gap: spacing.xxs }}>
        <Text variant="display">{fullName}</Text>
        <Text variant="body">
          {t('profile.levelLine', { level: profile.level, name: t(levelKey(profile.level)) })}
        </Text>
        {profile.university ? <Text variant="secondary">{profile.university.name}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
});
