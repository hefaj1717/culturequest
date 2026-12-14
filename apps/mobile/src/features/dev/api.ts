import type { Tables } from '@culturequest/db-types';

import { usesMockData } from '@/lib/mockApi';
import { toRpcResult } from '@/lib/rpcResult';
import { getSupabase } from '@/lib/supabase';

import type { CheckInTarget } from '../check-in/types';
import type { QrAccess, QrPayload, QrTarget } from './types';

/** Events from 30 min ago (check-in margin) up to this many hours ahead. */
const AHEAD_HOURS = 12;
const LIMIT = 30;

export type QrEventRow = Pick<Tables<'events'>, 'id' | 'title' | 'starts_at' | 'ends_at'> & {
  venue: Pick<Tables<'venues'>, 'name'>;
};
export type QrVenueRow = Pick<Tables<'venues'>, 'id' | 'name' | 'short_name'>;

export function toEventTarget(row: QrEventRow): QrTarget {
  return {
    kind: 'event',
    id: row.id,
    title: row.title,
    venueName: row.venue.name,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
  };
}

export function toVenueTarget(row: QrVenueRow): QrTarget {
  return {
    kind: 'venue',
    id: row.id,
    title: row.name,
    venueName: row.name,
    startsAt: null,
    endsAt: null,
  };
}

/** Roles from `user_roles` (never user_metadata) and the user's own organizations. */
export async function fetchQrAccess(): Promise<QrAccess> {
  if (usesMockData()) return { isAdmin: false, organizationIds: [] };
  const supabase = getSupabase();
  const { data: session } = await supabase.auth.getSession();
  const userId = session.session?.user.id;
  if (!userId) return { isAdmin: false, organizationIds: [] };
  const [roles, members] = await Promise.all([
    supabase.from('user_roles').select('role').eq('user_id', userId),
    supabase.from('organization_members').select('organization_id').eq('user_id', userId),
  ]);
  if (roles.error) throw roles.error;
  if (members.error) throw members.error;
  return {
    isAdmin: roles.data.some((row) => row.role === 'admin'),
    organizationIds: members.data.map((row) => row.organization_id),
  };
}

/** Approved events around now and venues the user may show a QR for. RLS still applies. */
export async function fetchQrTargets(access: QrAccess, now: Date): Promise<QrTarget[]> {
  if (!access.isAdmin && access.organizationIds.length === 0) return [];
  const supabase = getSupabase();
  let events = supabase
    .from('events')
    .select('id, title, starts_at, ends_at, venue:venues!inner(name)')
    .eq('status', 'approved')
    .gt('ends_at', new Date(now.getTime() - 30 * 60_000).toISOString())
    .lt('starts_at', new Date(now.getTime() + AHEAD_HOURS * 3_600_000).toISOString())
    .order('starts_at')
    .limit(LIMIT);
  let venues = supabase.from('venues').select('id, name, short_name').order('name').limit(LIMIT);
  if (!access.isAdmin) {
    events = events.in('organization_id', access.organizationIds);
    venues = venues.in('organization_id', access.organizationIds);
  }
  const [eventRows, venueRows] = await Promise.all([events, venues]);
  if (eventRows.error) throw eventRows.error;
  if (venueRows.error) throw venueRows.error;
  return [
    ...(eventRows.data as QrEventRow[]).map(toEventTarget),
    ...(venueRows.data as QrVenueRow[]).map(toVenueTarget),
  ];
}

export class QrPayloadError extends Error {
  constructor(readonly reason: string) {
    super(`QR payload refused: ${reason}`);
    this.name = 'QrPayloadError';
  }
}

/** The current rotating payload, made on the server from the target's secret. */
export async function fetchQrPayload(target: CheckInTarget): Promise<QrPayload> {
  const { data, error } =
    target.kind === 'event'
      ? await getSupabase().rpc('get_event_qr_payload', { p_event_id: target.id })
      : await getSupabase().rpc('get_venue_qr_payload', { p_venue_id: target.id });
  if (error) throw error;
  const result = toRpcResult(data);
  const payload = result.fields.payload;
  const refreshAt = result.fields.refresh_at;
  if (!result.success || typeof payload !== 'string' || typeof refreshAt !== 'string') {
    throw new QrPayloadError(result.error ?? 'unexpected_response');
  }
  return { payload, refreshAt };
}
