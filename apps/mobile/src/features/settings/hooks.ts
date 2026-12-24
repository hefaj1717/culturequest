import type { Language } from '@culturequest/i18n';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Share } from 'react-native';

import { forgetDeletedAccount } from '@/features/auth/sessionStore';

import { detectLanguage } from '@/lib/i18n';
import { setLanguagePreference } from '@/lib/preferences';

import { type AccountError, deleteMyAccount, exportMyData } from './accountApi';
import { saveMyLocale } from './api';

/**
 * Switches the language on this phone at once; the account's e-mail language follows in the
 * background (a failure there changes nothing on screen, the next switch tries again).
 */
export function useChangeLanguage() {
  const sync = useMutation({ mutationFn: saveMyLocale, retry: 2 });
  return (language: Language | null) => {
    void setLanguagePreference(language);
    sync.mutate(language ?? detectLanguage());
  };
}

/** "Pobierz moje dane": builds the export, then the system share sheet takes it from there. */
export function useExportMyData() {
  const { t } = useTranslation();
  return useMutation<string, AccountError>({
    networkMode: 'always',
    mutationFn: exportMyData,
    onSuccess: (json) => {
      void Share.share({ message: json, title: t('settings.export.shareTitle') });
    },
  });
}

/** Deletes the account, then signs out on this phone and wipes the cache, whatever happens. */
export function useDeleteMyAccount() {
  return useMutation<void, AccountError>({
    networkMode: 'always',
    mutationFn: async () => {
      await deleteMyAccount();
      await forgetDeletedAccount();
    },
  });
}
