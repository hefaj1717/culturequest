import { Linking, Platform } from 'react-native';

export interface MapPlace {
  name: string;
  latitude: number;
  longitude: number;
}

/** Directions in the phone's own maps app: Apple Maps on iOS, the default `geo:` handler on Android. */
export function directionsUrl(place: MapPlace, os: typeof Platform.OS = Platform.OS): string {
  const coords = `${place.latitude},${place.longitude}`;
  const name = encodeURIComponent(place.name);
  return os === 'ios'
    ? `https://maps.apple.com/?daddr=${coords}&q=${name}`
    : `geo:${coords}?q=${coords}(${name})`;
}

export async function openDirections(place: MapPlace): Promise<void> {
  await Linking.openURL(directionsUrl(place));
}
