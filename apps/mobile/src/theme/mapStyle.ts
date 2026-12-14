import type { MapStyleElement } from 'react-native-maps';

import { colors } from './tokens';

/**
 * Google Maps (Android) has no automatic dark mode, so the dark theme gets a calm style built
 * from our dark palette. iOS (Apple Maps) follows `userInterfaceStyle` instead.
 */
const dark = colors.dark;

export const darkMapStyle: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: dark.surface }] },
  { elementType: 'labels.text.fill', stylers: [{ color: dark.textSecondary }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: dark.background }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: dark.surfaceAlt }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: dark.border }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: dark.background }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];

/** Fewer distractions in light mode too: our pins are the only points of interest. */
export const lightMapStyle: MapStyleElement[] = [
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];
