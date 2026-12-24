import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useMyProfile } from '@/features/profile/hooks';
import { useTheme } from '@/theme';
import { ErrorState, ListItem, Skeleton, Text } from '@/ui';

/** The user's university and whether the student e-mail is confirmed; both open the flows. */
export function UniversitySettings() {
  const { t } = useTranslation();
  const { spacing, sizes } = useTheme();
  const profile = useMyProfile();

  const status = profile.data?.membershipStatus ?? null;
  const subtitle =
    status === 'verified'
      ? t('settings.universityVerified')
      : status === 'pending'
        ? t('settings.universityPending')
        : t('settings.universityNone');

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="heading" accessibilityRole="header">
        {t('settings.university')}
      </Text>
      {profile.isPending ? (
        <View accessible accessibilityLabel={t('common.loading')}>
          <Skeleton height={sizes.listItemMinHeight} radius="field" />
        </View>
      ) : profile.isError ? (
        <ErrorState onRetry={() => void profile.refetch()} retrying={profile.isFetching} />
      ) : (
        <View>
          <ListItem
            title={profile.data.university?.name ?? t('settings.noUniversity')}
            subtitle={subtitle}
            divider
            accessibilityLabel={`${t('settings.changeUniversity')}: ${
              profile.data.university?.name ?? t('settings.noUniversity')
            }, ${subtitle}`}
            trailing={
              <Text variant="label" color="primary">
                {t('settings.change')}
              </Text>
            }
            onPress={() => router.push('/settings/university')}
          />
          {status === 'pending' ? (
            <ListItem
              title={t('settings.studentEmail')}
              subtitle={t('settings.studentEmailLead')}
              divider
              trailing={
                <Text variant="label" color="primary">
                  {t('settings.add')}
                </Text>
              }
              onPress={() => router.push('/settings/student-email')}
            />
          ) : null}
        </View>
      )}
    </View>
  );
}
