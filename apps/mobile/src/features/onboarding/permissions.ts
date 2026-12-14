/**
 * System prompt for notifications. Only the permission: push tokens come with notifications
 * (and do not work in Expo Go on Android anyway). Loaded lazily so the module is not imported
 * at startup.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  const Notifications = await import('expo-notifications');
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const answer = await Notifications.requestPermissionsAsync();
  return answer.granted;
}
