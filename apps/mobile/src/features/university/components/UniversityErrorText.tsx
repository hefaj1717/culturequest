import { useTranslation } from 'react-i18next';

import { Text } from '@/ui';

import { UniversityError } from '../api';

export function UniversityErrorText({ error }: { error: unknown }) {
  const { t } = useTranslation();
  if (!error) return null;
  const key = error instanceof UniversityError ? error.key : 'generic';
  const attemptsLeft = error instanceof UniversityError ? error.attemptsLeft : null;
  return (
    <Text variant="secondary" color="danger" accessibilityRole="alert">
      {key === 'invalidCode' && attemptsLeft !== null
        ? t('university.errors.invalidCodeLeft', { count: attemptsLeft })
        : t(`university.errors.${key}`)}
    </Text>
  );
}
