import { useQuery } from '@tanstack/react-query';

import { fetchUnreadCount } from './api';

export const notificationKeys = {
  all: ['notifications'] as const,
  unread: () => [...notificationKeys.all, 'unread'] as const,
};

export function useUnreadNotificationsCount() {
  return useQuery({ queryKey: notificationKeys.unread(), queryFn: fetchUnreadCount });
}
