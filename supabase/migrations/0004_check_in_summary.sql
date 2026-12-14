-- 0004: check-in answers carry what the success screen shows (stage 5).
--
-- The app opens the scanner from one event, but the QR code decides where the user checks in
-- (code B scanned on the details of A = check-in to B). So the success screen needs the name of
-- the place and event that was actually checked into, plus the level before and after, to say
-- "Nowy poziom". The check-in logic itself does not change: the 0001 functions move to
-- private.*_core unchanged, and the public RPCs become thin wrappers that add these fields to a
-- successful answer. Failed answers are returned as they are (no names for unapproved events).

alter function public.check_in(uuid, text, double precision, double precision, double precision)
  rename to check_in_event_core;
alter function public.check_in_event_core(uuid, text, double precision, double precision, double precision)
  set schema private;
alter function public.check_in_venue(uuid, text, double precision, double precision, double precision)
  rename to check_in_venue_core;
alter function public.check_in_venue_core(uuid, text, double precision, double precision, double precision)
  set schema private;

-- The grants moved with the functions: only the wrappers below are the API.
revoke all on function
  private.check_in_event_core(uuid, text, double precision, double precision, double precision),
  private.check_in_venue_core(uuid, text, double precision, double precision, double precision)
from public, anon, authenticated;

-- Fields added to a successful check-in answer. The level before is derived from the answer
-- itself (total minus everything this check-in awarded, quests included), so it does not depend
-- on reading the profile before the check-in.
create function private.check_in_summary(p_result jsonb, p_event_id uuid, p_venue_id uuid)
returns jsonb language sql stable set search_path = '' as $$
  with gain as (
    select coalesce((p_result ->> 'xp_earned')::integer, 0)
      + coalesce((select sum((q ->> 'xp_earned')::integer)
                  from jsonb_array_elements(coalesce(p_result -> 'completed_quests', '[]'::jsonb)) q), 0)::integer
      as xp
  )
  select jsonb_build_object(
    'event_title', (select e.title from public.events e where e.id = p_event_id),
    'venue_id', v.id,
    'venue_name', v.name,
    'venue_short_name', v.short_name,
    'level', (select l.level from private.level_for_xp((p_result ->> 'total_xp')::integer) l),
    'previous_level', (select l.level from private.level_for_xp(
      (p_result ->> 'total_xp')::integer - (select g.xp from gain g)) l)
  )
  from public.venues v
  where v.id = p_venue_id;
$$;

revoke all on function private.check_in_summary(jsonb, uuid, uuid) from public, anon, authenticated;

create function public.check_in(p_event_id uuid, p_qr_payload text, p_lat double precision,
  p_lng double precision, p_accuracy double precision)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_result jsonb;
begin
  if auth.uid() is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  -- The core checks the student role, the code, time, distance and the rate limit.
  v_result := private.check_in_event_core(p_event_id, p_qr_payload, p_lat, p_lng, p_accuracy);
  if (v_result ->> 'success')::boolean is not true then
    return v_result;
  end if;
  return v_result || private.check_in_summary(v_result, p_event_id,
    (select e.venue_id from public.events e where e.id = p_event_id));
end;
$$;

create function public.check_in_venue(p_venue_id uuid, p_qr_payload text, p_lat double precision,
  p_lng double precision, p_accuracy double precision)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_result jsonb;
begin
  if auth.uid() is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  v_result := private.check_in_venue_core(p_venue_id, p_qr_payload, p_lat, p_lng, p_accuracy);
  if (v_result ->> 'success')::boolean is not true then
    return v_result;
  end if;
  return v_result || private.check_in_summary(v_result, null, p_venue_id);
end;
$$;

revoke all on function
  public.check_in(uuid, text, double precision, double precision, double precision),
  public.check_in_venue(uuid, text, double precision, double precision, double precision)
from public, anon;
grant execute on function
  public.check_in(uuid, text, double precision, double precision, double precision),
  public.check_in_venue(uuid, text, double precision, double precision, double precision)
to authenticated;
