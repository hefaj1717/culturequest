import { BellIcon } from 'phosphor-react-native/src/icons/Bell';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { dayPart } from '@/lib/format';
import { useTheme } from '@/theme';
import { IconButton, Skeleton, Text } from '@/ui';

interface HomeHeaderProps {
  now: Date;
  /** Undefined while the profile loads; greeting without a name if it failed. */
  firstName: string | null | undefined;
  unreadCount: number;
  onNotifications: () => void;
}

/** "Dobry wieczór, Tomek" and the bell. No avatar – that lives in the Profile tab. */
export function HomeHeader({ now, firstName, unreadCount, onNotifications }: HomeHeaderProps) {
  const { t } = useTranslation();
  const { spacing, typography } = useTheme();
  const part = dayPart(now);

  return (
    <View style={[styles.row, { gap: spacing.sm, paddingTop: spacing.md }]}>
      <View style={styles.greeting}>
        {firstName === undefined ? (
          <Skeleton width="70%" height={typography.title.lineHeight} />
        ) : (
          <Text variant="title">
            {firstName ? t(`home.greeting.${part}`, { name: firstName }) : t(`home.hello.${part}`)}
          </Text>
        )}
      </View>
      <IconButton
        icon={BellIcon}
        badge={unreadCount > 0}
        accessibilityLabel={
          unreadCount > 0
            ? t('home.notificationsUnread', { count: unreadCount })
            : t('home.notifications')
        }
        onPress={onNotifications}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  greeting: { flex: 1 },
});
