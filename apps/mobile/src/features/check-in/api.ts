import { mockResponse, usesMockData } from '@/lib/mockApi';
import { toRpcResult } from '@/lib/rpcResult';
import { getSupabase } from '@/lib/supabase';

import { buildMockEventRows } from '../events/mock';
import { checkInErrorCode } from './logic';
import type {
  CheckInRejection,
  CheckInRequest,
  CheckInSuccess,
  CheckInTarget,
  CompletedQuest,
} from './types';

/** `completed_quests[]` item of a check-in answer (`private.progress_quests`, 0001). */
export interface CompletedQuestRow {
  quest_id: string;
  title: string;
  xp_earned: number;
  tokens_earned: number;
}

/** A successful `check_in()` / `check_in_venue()` answer (0001 + fields from 0004). */
export interface CheckInSuccessRow {
  check_in_id: string;
  xp_earned: number;
  tokens_earned: number;
  distance_m: number;
  completed_quests: CompletedQuestRow[];
  total_xp: number;
  tokens: number;
  event_title: string | null;
  venue_id: string;
  venue_name: string;
  venue_short_name: string;
  level: number;
  previous_level: number;
}

/** A rejected answer: `{ success: false, error, distance_m? | accuracy_m? | opens_at? }`. */
export interface CheckInRejectionRow {
  error: string | null;
  distance_m?: number | null;
  accuracy_m?: number | null;
  opens_at?: string | null;
}

export function toCompletedQuest(row: CompletedQuestRow): CompletedQuest {
  return {
    id: row.quest_id,
    title: row.title,
    xpEarned: row.xp_earned,
    tokensEarned: row.tokens_earned,
  };
}

export function toCheckInSuccess(row: CheckInSuccessRow, target: CheckInTarget): CheckInSuccess {
  return {
    checkInId: row.check_in_id,
    target,
    eventTitle: row.event_title,
    venue: { id: row.venue_id, name: row.venue_name, shortName: row.venue_short_name },
    xpEarned: row.xp_earned,
    tokensEarned: row.tokens_earned,
    distanceM: row.distance_m,
    completedQuests: row.completed_quests.map(toCompletedQuest),
    totalXp: row.total_xp,
    tokens: row.tokens,
    level: row.level,
    previousLevel: row.previous_level,
  };
}

export function toCheckInRejection(row: CheckInRejectionRow): CheckInRejection {
  return {
    code: checkInErrorCode(row.error),
    reason: row.error ?? 'unexpected_response',
    distanceM: row.distance_m ?? null,
    accuracyM: row.accuracy_m ?? null,
    opensAt: row.opens_at ?? null,
  };
}

/** Thrown for every check-in the server (or the phone) refused; screens read `rejection`. */
export class CheckInRejectedError extends Error {
  constructor(readonly rejection: CheckInRejection) {
    super(`Check-in rejected: ${rejection.reason}`);
    this.name = 'CheckInRejectedError';
  }
}

/** A decoded `jsonb` object (the RPC answer or one of its items). */
type Fields = Record<string, unknown>;

function num(fields: Fields, key: string): number | null {
  const value = fields[key];
  return typeof value === 'number' ? value : null;
}

function str(fields: Fields, key: string): string | null {
  const value = fields[key];
  return typeof value === 'string' ? value : null;
}

function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readQuest(value: unknown): CompletedQuestRow | null {
  if (!isFields(value)) return null;
  const id = str(value, 'quest_id');
  const title = str(value, 'title');
  const xp = num(value, 'xp_earned');
  const tokens = num(value, 'tokens_earned');
  if (id === null || title === null || xp === null || tokens === null) return null;
  return { quest_id: id, title, xp_earned: xp, tokens_earned: tokens };
}

/** The RPC returns `jsonb`: check the shape here, so nothing downstream trusts a guess. */
export function readSuccessRow(fields: Fields): CheckInSuccessRow | null {
  const quests = fields.completed_quests;
  const questRows = Array.isArray(quests) ? quests.map(readQuest) : null;
  const row = {
    check_in_id: str(fields, 'check_in_id'),
    xp_earned: num(fields, 'xp_earned'),
    tokens_earned: num(fields, 'tokens_earned'),
    distance_m: num(fields, 'distance_m'),
    total_xp: num(fields, 'total_xp'),
    tokens: num(fields, 'tokens'),
    venue_id: str(fields, 'venue_id'),
    venue_name: str(fields, 'venue_name'),
    venue_short_name: str(fields, 'venue_short_name'),
    level: num(fields, 'level'),
    previous_level: num(fields, 'previous_level'),
  };
  if (Object.values(row).some((value) => value === null)) return null;
  if (!questRows || questRows.some((quest) => quest === null)) return null;
  return {
    ...(row as { [K in keyof typeof row]: NonNullable<(typeof row)[K]> }),
    event_title: str(fields, 'event_title'),
    completed_quests: questRows as CompletedQuestRow[],
  };
}

async function mockCheckIn({ code }: CheckInRequest): Promise<CheckInSuccess> {
  const rows = buildMockEventRows(new Date());
  const event = rows.find((row) => row.id === code.target.id) ?? rows[0];
  if (!event) throw new Error('mock events are empty');
  const row: CheckInSuccessRow = {
    check_in_id: 'mock-check-in',
    xp_earned: event.xp_reward,
    tokens_earned: event.token_reward,
    distance_m: 40,
    completed_quests: [],
    total_xp: 120,
    tokens: 15,
    event_title: code.target.kind === 'event' ? event.title : null,
    venue_id: event.venue_id,
    venue_name: event.venue_name,
    venue_short_name: event.venue_short_name,
    level: 2,
    previous_level: 1,
  };
  return mockResponse(toCheckInSuccess(row, code.target), toCheckInSuccess(row, code.target));
}

/**
 * Asks Postgres to check the user in. The server checks the code, the time window, the
 * distance and the rate limit; the phone only sends what it scanned and where it is.
 */
export async function submitCheckIn(request: CheckInRequest): Promise<CheckInSuccess> {
  if (usesMockData()) return mockCheckIn(request);
  const { code, location } = request;
  const common = {
    p_qr_payload: code.payload,
    p_lat: location.latitude,
    p_lng: location.longitude,
    p_accuracy: location.accuracy,
  };
  const { data, error } =
    code.target.kind === 'event'
      ? await getSupabase().rpc('check_in', { ...common, p_event_id: code.target.id })
      : await getSupabase().rpc('check_in_venue', { ...common, p_venue_id: code.target.id });
  if (error) throw error;

  const result = toRpcResult(data);
  if (!result.success) {
    throw new CheckInRejectedError(
      toCheckInRejection({
        error: result.error,
        distance_m: num(result.fields, 'distance_m'),
        accuracy_m: num(result.fields, 'accuracy_m'),
        opens_at: str(result.fields, 'opens_at'),
      }),
    );
  }
  const row = readSuccessRow(result.fields);
  if (!row) throw new CheckInRejectedError(toCheckInRejection({ error: 'unexpected_response' }));
  return toCheckInSuccess(row, code.target);
}
