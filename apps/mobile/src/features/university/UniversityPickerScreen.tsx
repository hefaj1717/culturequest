import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { useTheme } from '@/theme';
import { Button, Skeleton, Text } from '@/ui';

import { UniversityList } from './components/UniversityList';
import { useClaimUniversity, useSetMyUniversity, useUniversities } from './hooks';
import type { MembershipStatus } from './types';

const SKELETON_ROWS = [0, 1, 2];

export interface UniversityPickerScreenProps {
  /** `null` status = "Nie studiuję". `verified` means no student e-mail is needed. */
  onDone: (status: MembershipStatus | null) => void;
}

/**
 * First tries the confirmed login e-mail (e.g. ola@umcs.pl → UMCS, verified at once);
 * otherwise the user picks from the list or says they do not study.
 */
export function UniversityPickerScreen({ onDone }: UniversityPickerScreenProps) {
  const { t } = useTranslation();
  const { sizes } = useTheme();
  const claim = useClaimUniversity();
  const pick = useSetMyUniversity();
  const universities = useUniversities();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    claim.mutate();
  }, [claim]);

  if (claim.isPending || claim.isIdle) {
    return (
      <AuthLayout title={t('university.title')}>
        {SKELETON_ROWS.map((row) => (
          <Skeleton key={row} height={sizes.listItemMinHeight} radius="field" />
        ))}
      </AuthLayout>
    );
  }

  const claimedId = claim.data ?? null;
  if (claimedId) {
    const name = universities.data?.find((u) => u.id === claimedId)?.name ?? claimedId;
    return (
      <AuthLayout
        title={t('university.recognisedTitle')}
        lead={t('university.recognised', { name })}
      >
        <Button fullWidth label={t('onboarding.next')} onPress={() => onDone('verified')} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={t('university.title')} lead={t('university.lead')}>
      <UniversityList
        disabled={pick.isPending}
        onPick={(university) =>
          pick.mutate(university.id, { onSuccess: (status) => onDone(status) })
        }
      />
      {pick.isError ? (
        <Text variant="secondary" color="danger" accessibilityRole="alert">
          {t('common.errorBody')}
        </Text>
      ) : null}
      <Button
        variant="text"
        label={t('university.notStudying')}
        disabled={pick.isPending}
        onPress={() => pick.mutate(null, { onSuccess: () => onDone(null) })}
      />
    </AuthLayout>
  );
}
