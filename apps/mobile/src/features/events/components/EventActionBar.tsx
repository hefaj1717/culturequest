import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';
import { Button, Text } from '@/ui';

import type { EventAction } from '../logic';

interface EventActionBarProps {
  action: EventAction;
  isGoing: boolean;
  xpReward: number;
  onToggleGoing: () => void;
  onCheckIn: () => void;
  /** "Wybieram się" could not be saved (the change was already rolled back). */
  goingFailed: boolean;
}

/**
 * Stuck to the bottom. Before the event: "Wybieram się" (filled) or "Wybierasz się" (outline,
 * tap to cancel). During: "Zrób check-in" in the accent. After a check-in: plain text.
 */
export function EventActionBar({
  action,
  isGoing,
  xpReward,
  onToggleGoing,
  onCheckIn,
  goingFailed,
}: EventActionBarProps) {
  const { t } = useTranslation();
  const { colors, spacing, sizes } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        paddingHorizontal: spacing.screen,
        paddingTop: spacing.sm,
        paddingBottom: Math.max(insets.bottom, spacing.sm),
        gap: spacing.xs,
        borderTopWidth: sizes.hairline,
        borderTopColor: colors.border,
        backgroundColor: colors.background,
      }}
    >
      {goingFailed ? (
        <Text variant="secondary" color="danger" accessibilityLiveRegion="polite">
          {t('events.details.goingFailed')}
        </Text>
      ) : null}
      {action === 'going' ? (
        <Button
          fullWidth
          haptic
          variant={isGoing ? 'outline' : 'primary'}
          label={isGoing ? t('events.details.goingOn') : t('events.details.going')}
          accessibilityHint={isGoing ? t('events.details.goingOnHint') : undefined}
          accessibilityState={{ selected: isGoing }}
          onPress={onToggleGoing}
        />
      ) : action === 'checkIn' ? (
        <Button
          fullWidth
          haptic
          variant="accent"
          label={t('events.details.checkIn')}
          onPress={onCheckIn}
        />
      ) : (
        <View style={{ minHeight: sizes.buttonHeight, justifyContent: 'center' }}>
          <Text variant="label" align="center" color="textSecondary">
            {action === 'checkedIn'
              ? t('events.details.checkedIn', { xp: xpReward })
              : t('events.details.ended')}
          </Text>
        </View>
      )}
    </View>
  );
}
