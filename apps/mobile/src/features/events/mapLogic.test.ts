import { toEventListItem } from './api';
import {
  buildVenueIndex,
  clusterRegion,
  groupByVenue,
  LUBLIN_REGION,
  markersFor,
  regionToBBox,
  regionToZoom,
} from './mapLogic';
import { buildMockEventRows } from './mock';

const now = new Date(2026, 11, 8, 18);
const events = buildMockEventRows(now).map(toEventListItem);

describe('map logic', () => {
  it('puts several events in one place on one pin and marks live places', () => {
    const pins = groupByVenue(events, now);
    expect(pins).toHaveLength(6);
    const csk = pins.find((pin) => pin.venue.id === 'venue-csk');
    expect(csk?.events.map((event) => event.id)).toEqual([
      'event-klezmer-csk',
      'event-sitodruk-csk',
    ]);
    expect(csk?.live).toBe(true);
    expect(pins.find((pin) => pin.venue.id === 'venue-chatka')?.live).toBe(false);
  });

  it('converts a region to a zoom level and a bounding box', () => {
    expect(regionToZoom({ ...LUBLIN_REGION, longitudeDelta: 360 })).toBe(0);
    expect(regionToZoom({ ...LUBLIN_REGION, longitudeDelta: 0.0055 })).toBe(16);
    expect(
      regionToBBox({ latitude: 50, longitude: 20, latitudeDelta: 2, longitudeDelta: 4 }),
    ).toEqual([18, 49, 22, 51]);
  });

  it('clusters the Old Town when zoomed out and splits it when zoomed in', () => {
    const index = buildVenueIndex(groupByVenue(events, now));
    const wide = markersFor(index, { ...LUBLIN_REGION, latitudeDelta: 0.5, longitudeDelta: 0.5 });
    const cluster = wide.find((marker) => marker.type === 'cluster');
    expect(cluster).toBeDefined();
    if (!cluster) return;

    const closer = clusterRegion(index, cluster);
    expect(closer.longitudeDelta).toBeLessThan(0.5);
    const close = markersFor(index, {
      ...LUBLIN_REGION,
      latitudeDelta: 0.002,
      longitudeDelta: 0.002,
    });
    expect(close.every((marker) => marker.type === 'venue')).toBe(true);
  });

  it('shows every venue as its own pin above the clustering zoom', () => {
    const index = buildVenueIndex(groupByVenue(events, now));
    const features = index.cluster.getClusters([-180, -85, 180, 85], 17);
    expect(features).toHaveLength(6);
    expect(features.every((feature) => !('cluster' in feature.properties))).toBe(true);
  });
});
