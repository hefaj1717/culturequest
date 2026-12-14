import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import { darkMapStyle, lightMapStyle, useTheme } from '@/theme';

import {
  buildVenueIndex,
  clusterRegion,
  groupByVenue,
  LUBLIN_REGION,
  markersFor,
  type MapMarker,
  type MapRegion,
  type VenuePin,
} from '../mapLogic';
import type { EventListItem } from '../types';
import { ClusterPinView, VenuePinView } from './MapPin';
import { VenueSheet } from './VenueSheet';

interface EventMapProps {
  events: EventListItem[];
  now: Date;
  onOpen: (event: EventListItem) => void;
}

/**
 * Apple Maps on iOS, Google on Android. One pin per venue, grouped into clusters when zoomed
 * out; a venue opens a sheet with its events.
 */
export default function EventMap({ events, now, onOpen }: EventMapProps) {
  const { t } = useTranslation();
  const { scheme, motion } = useTheme();
  const mapRef = useRef<MapView>(null);
  const [region, setRegion] = useState<MapRegion>(LUBLIN_REGION);
  const [selected, setSelected] = useState<VenuePin | null>(null);
  const index = useMemo(() => buildVenueIndex(groupByVenue(events, now)), [events, now]);
  const markers = markersFor(index, region);

  const onMarker = (marker: MapMarker) => {
    if (marker.type === 'venue') setSelected(marker.pin);
    else mapRef.current?.animateToRegion(clusterRegion(index, marker), motion.durationBase);
  };

  return (
    <View style={styles.fill}>
      <MapView
        ref={mapRef}
        style={styles.fill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={LUBLIN_REGION}
        onRegionChangeComplete={setRegion}
        userInterfaceStyle={scheme}
        customMapStyle={scheme === 'dark' ? darkMapStyle : lightMapStyle}
        showsPointsOfInterests={false}
        toolbarEnabled={false}
        accessibilityLabel={t('discover.mapLabel')}
      >
        {markers.map((marker) => (
          <Marker
            key={marker.key}
            coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
            onPress={() => onMarker(marker)}
            // Static views: no re-render on every frame of a pan.
            tracksViewChanges={false}
            accessibilityRole="button"
            accessibilityLabel={
              marker.type === 'venue'
                ? t('discover.pinLabel', {
                    place: marker.pin.venue.name,
                    count: marker.pin.events.length,
                  })
                : t('discover.clusterLabel', { count: marker.venueCount })
            }
          >
            {marker.type === 'venue' ? (
              <VenuePinView label={marker.pin.venue.shortName} live={marker.pin.live} />
            ) : (
              <ClusterPinView count={marker.venueCount} />
            )}
          </Marker>
        ))}
      </MapView>
      <VenueSheet
        pin={selected}
        now={now}
        onClose={() => setSelected(null)}
        onOpen={(event) => {
          setSelected(null);
          onOpen(event);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
