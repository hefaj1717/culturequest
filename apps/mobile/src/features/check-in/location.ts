import * as Location from 'expo-location';

import { toLocationAccess, type LocationAccess, type LocationFix } from './locationLogic';

/**
 * expo-location, used only while the check-in screen is open (foreground, "while using the
 * app"). Coordinates never leave this feature except in the check-in request, and the server
 * stores only the distance.
 */
export async function getLocationAccess(): Promise<LocationAccess> {
  return toLocationAccess(await Location.getForegroundPermissionsAsync());
}

/** Shows the system prompt (when the OS still allows it) and returns the new state. */
export async function requestLocationAccess(): Promise<LocationAccess> {
  return toLocationAccess(await Location.requestForegroundPermissionsAsync());
}

export function locationServicesEnabled(): Promise<boolean> {
  return Location.hasServicesEnabledAsync();
}

/** Streams readings about once a second; call the returned function to stop. */
export async function watchLocation(onFix: (fix: LocationFix) => void): Promise<() => void> {
  const subscription = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
    (position) => {
      const { latitude, longitude, accuracy } = position.coords;
      // A reading without an accuracy cannot be judged; the next one usually has it.
      if (accuracy === null) return;
      onFix({ latitude, longitude, accuracy, timestamp: position.timestamp });
    },
  );
  return () => subscription.remove();
}
