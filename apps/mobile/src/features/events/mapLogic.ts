import Supercluster from 'supercluster';

import { isLive } from './logic';
import type { EventListItem, Venue } from './types';

/** Old Town of Lublin; the map opens here. */
export const LUBLIN_REGION: MapRegion = {
  latitude: 51.2465,
  longitude: 22.5684,
  latitudeDelta: 0.06,
  longitudeDelta: 0.06,
};

/** Above this zoom every venue gets its own pin. */
const MAX_CLUSTER_ZOOM = 16;
const CLUSTER_RADIUS_PX = 48;

export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

/** One pin per venue: several events in one place share it. */
export interface VenuePin {
  venue: Venue;
  events: EventListItem[];
  /** Something is on there right now (accent dot). */
  live: boolean;
}

export type MapMarker =
  | { type: 'venue'; key: string; latitude: number; longitude: number; pin: VenuePin }
  | {
      type: 'cluster';
      key: string;
      latitude: number;
      longitude: number;
      clusterId: number;
      venueCount: number;
    };

export function groupByVenue(events: EventListItem[], now: Date): VenuePin[] {
  const pins = new Map<string, VenuePin>();
  for (const event of events) {
    const pin = pins.get(event.venue.id) ?? { venue: event.venue, events: [], live: false };
    pin.events.push(event);
    pin.live ||= isLive(event, now);
    pins.set(event.venue.id, pin);
  }
  return [...pins.values()];
}

/** Web-mercator zoom level that shows `longitudeDelta` degrees across the map. */
export function regionToZoom(region: MapRegion): number {
  const zoom = Math.log2(360 / Math.max(region.longitudeDelta, 1e-6));
  return Math.max(0, Math.min(20, Math.round(zoom)));
}

export function regionToBBox(region: MapRegion): [number, number, number, number] {
  const halfLng = region.longitudeDelta / 2;
  const halfLat = region.latitudeDelta / 2;
  return [
    region.longitude - halfLng,
    region.latitude - halfLat,
    region.longitude + halfLng,
    region.latitude + halfLat,
  ];
}

interface PinProps {
  pinIndex: number;
}

export type VenueIndex = { cluster: Supercluster<PinProps>; pins: VenuePin[] };

export function buildVenueIndex(pins: VenuePin[]): VenueIndex {
  const cluster = new Supercluster<PinProps>({
    radius: CLUSTER_RADIUS_PX,
    maxZoom: MAX_CLUSTER_ZOOM,
  });
  cluster.load(
    pins.map((pin, pinIndex) => ({
      type: 'Feature' as const,
      properties: { pinIndex },
      geometry: {
        type: 'Point' as const,
        coordinates: [pin.venue.longitude, pin.venue.latitude],
      },
    })),
  );
  return { cluster, pins };
}

/** Pins and clusters visible in `region`. */
export function markersFor(index: VenueIndex, region: MapRegion): MapMarker[] {
  return index.cluster
    .getClusters(regionToBBox(region), regionToZoom(region))
    .flatMap((feature): MapMarker[] => {
      const [longitude, latitude] = feature.geometry.coordinates as [number, number];
      const properties = feature.properties;
      if ('cluster' in properties && properties.cluster) {
        return [
          {
            type: 'cluster',
            key: `cluster-${properties.cluster_id}`,
            latitude,
            longitude,
            clusterId: properties.cluster_id,
            venueCount: properties.point_count,
          },
        ];
      }
      const pin = index.pins[(properties as PinProps).pinIndex];
      return pin ? [{ type: 'venue', key: pin.venue.id, latitude, longitude, pin }] : [];
    });
}

/** Region that opens a cluster: centred on it, at the zoom where it splits. */
export function clusterRegion(index: VenueIndex, marker: MapMarker): MapRegion {
  if (marker.type !== 'cluster') {
    return { ...LUBLIN_REGION, latitude: marker.latitude, longitude: marker.longitude };
  }
  const zoom = Math.min(index.cluster.getClusterExpansionZoom(marker.clusterId), 20);
  const delta = 360 / 2 ** zoom;
  return {
    latitude: marker.latitude,
    longitude: marker.longitude,
    latitudeDelta: delta,
    longitudeDelta: delta,
  };
}
