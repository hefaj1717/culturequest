import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { profileKeys } from '@/features/profile/hooks';

import {
  claimUniversityFromLoginEmail,
  fetchUniversities,
  requestStudentEmailCode,
  setMyUniversity,
  verifyStudentEmailCode,
} from './api';

/** Reference data, memory only (not on the persisted list). */
export const universityKeys = {
  list: () => ['universities'] as const,
};

export function useUniversities() {
  return useQuery({ queryKey: universityKeys.list(), queryFn: fetchUniversities });
}

function useMembershipMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // The profile shows the university; refresh it once the membership changed.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: profileKeys.all }),
  });
}

export function useClaimUniversity() {
  return useMembershipMutation(claimUniversityFromLoginEmail);
}

export function useSetMyUniversity() {
  return useMembershipMutation(setMyUniversity);
}

export function useRequestStudentEmailCode() {
  const { i18n } = useTranslation();
  return useMutation({
    mutationFn: (studentEmail: string) => requestStudentEmailCode(studentEmail, i18n.language),
  });
}

export function useVerifyStudentEmailCode() {
  return useMembershipMutation(verifyStudentEmailCode);
}
