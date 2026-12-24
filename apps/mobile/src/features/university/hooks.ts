import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { leaderboardKeys } from '@/features/leaderboard/hooks';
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
    // The profile shows the university and the ranking marks it; refresh both.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: profileKeys.all }),
        queryClient.invalidateQueries({ queryKey: leaderboardKeys.all }),
      ]),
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
