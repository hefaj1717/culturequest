/**
 * react-native-maps renders native views; in Jest the map is a plain View and markers are
 * pressable Views with their accessibility label, so tests can find and tap pins.
 */
import { forwardRef, useImperativeHandle, type ReactNode } from 'react';
import { Pressable, View, type AccessibilityRole } from 'react-native';

export const PROVIDER_GOOGLE = 'google';

interface MapViewProps {
  children?: ReactNode;
  accessibilityLabel?: string;
}

const MapView = forwardRef<{ animateToRegion: () => void }, MapViewProps>(function MapView(
  { children, accessibilityLabel },
  ref,
) {
  useImperativeHandle(ref, () => ({ animateToRegion: jest.fn() }));
  return <View accessibilityLabel={accessibilityLabel}>{children}</View>;
});

interface MarkerProps {
  children?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole;
}

export function Marker({ children, onPress, accessibilityLabel, accessibilityRole }: MarkerProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole}
    >
      {children}
    </Pressable>
  );
}

export default MapView;
