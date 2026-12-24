-- Account: data export and self-service deletion (stage 7).
--
-- * export_my_data(): everything stored about the caller, as one JSON document. Never reward
--   codes, e-mail verification codes (hashes), rate-limit counters, the audit log or anything
--   about other people (who confirmed a redemption, other attendees).
-- * delete_my_account(): deletes the caller's auth user; every personal table cascades from
--   profiles. Staff accounts (organizer, partner, admin) are refused here, in the database:
--   their rows are referenced by events, rewards and confirmations and are removed by hand.
--   Afterwards the audit log is cleaned of every entry that names the user (including the
--   entries the cascade itself writes, e.g. the user_roles delete).
--
-- What deletion does to shared data (see docs/etap-7-raport.md):
-- * confirmed redemptions disappear: the stock already went down at confirmation and stays as
--   it is (no trigger gives it back); partner counts of redemptions go down by the user's;
-- * a pending hold disappears: the item is free again (stock_left counts only live holds);
-- * check-ins and RSVPs disappear: attendance and "X osób się wybiera" (going_count trigger)
--   go down; universities lose an active student in the ranking.
-- * files: Storage refuses SQL deletes (orphaned files), so the app removes the user's
--   avatars through the Storage API first; this function refuses while any remain.

-- ============================================================================================
-- export_my_data
-- ============================================================================================

create function public.export_my_data()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'format', 'culturequest-export-v1',
    'exported_at', now(),
    'account', (
      select jsonb_build_object('email', u.email, 'created_at', u.created_at,
        'last_sign_in_at', u.last_sign_in_at)
      from auth.users u where u.id = v_uid),
    'profile', (
      select jsonb_build_object('first_name', p.first_name, 'last_name', p.last_name,
        'avatar_url', p.avatar_url, 'city_id', p.city_id, 'locale', p.locale, 'xp', p.xp,
        'tokens', p.tokens, 'age_confirmed_at', p.age_confirmed_at,
        'onboarding_completed_at', p.onboarding_completed_at, 'created_at', p.created_at)
      from public.profiles p where p.id = v_uid),
    'roles', coalesce((
      select jsonb_agg(jsonb_build_object('role', r.role, 'created_at', r.created_at) order by r.created_at)
      from public.user_roles r where r.user_id = v_uid), '[]'::jsonb),
    'university', (
      select jsonb_build_object('university', un.name, 'student_email', m.student_email,
        'status', m.status, 'verified_at', m.verified_at, 'created_at', m.created_at)
      from public.user_university_memberships m
      join public.universities un on un.id = m.university_id
      where m.user_id = v_uid),
    'check_ins', coalesce((
      select jsonb_agg(jsonb_build_object('created_at', c.created_at, 'event', e.title,
        'venue', v.name, 'distance_m', c.distance_m, 'xp_earned', c.xp_earned,
        'tokens_earned', c.tokens_earned) order by c.created_at)
      from public.check_ins c
      join public.venues v on v.id = c.venue_id
      left join public.events e on e.id = c.event_id
      where c.user_id = v_uid), '[]'::jsonb),
    'check_in_attempts', coalesce((
      select jsonb_agg(jsonb_build_object('created_at', a.created_at, 'target_kind', a.target_kind,
        'target_id', a.target_id, 'result', a.result) order by a.created_at)
      from public.check_in_attempts a where a.user_id = v_uid), '[]'::jsonb),
    'rsvps', coalesce((
      select jsonb_agg(jsonb_build_object('event', e.title, 'starts_at', e.starts_at,
        'status', r.status, 'created_at', r.created_at) order by r.created_at)
      from public.event_rsvps r join public.events e on e.id = r.event_id
      where r.user_id = v_uid), '[]'::jsonb),
    'xp_transactions', coalesce((
      select jsonb_agg(jsonb_build_object('created_at', x.created_at, 'amount', x.amount,
        'balance_after', x.balance_after, 'source_type', x.source_type, 'reason', x.reason)
        order by x.created_at)
      from public.xp_transactions x where x.user_id = v_uid), '[]'::jsonb),
    'token_transactions', coalesce((
      select jsonb_agg(jsonb_build_object('created_at', x.created_at, 'amount', x.amount,
        'balance_after', x.balance_after, 'source_type', x.source_type, 'reason', x.reason)
        order by x.created_at)
      from public.token_transactions x where x.user_id = v_uid), '[]'::jsonb),
    -- No `code` and no `confirmed_by` (that is the barista, another person).
    'reward_redemptions', coalesce((
      select jsonb_agg(jsonb_build_object('reward', rw.title, 'partner', o.name,
        'token_cost', rr.token_cost, 'status', rr.status, 'created_at', rr.created_at,
        'expires_at', rr.expires_at, 'confirmed_at', rr.confirmed_at) order by rr.created_at)
      from public.reward_redemptions rr
      join public.rewards rw on rw.id = rr.reward_id
      join public.organizations o on o.id = rr.organization_id
      where rr.user_id = v_uid), '[]'::jsonb),
    'quest_completions', coalesce((
      select jsonb_agg(jsonb_build_object('quest', q.title, 'xp_earned', qc.xp_earned,
        'tokens_earned', qc.tokens_earned, 'completed_at', qc.completed_at) order by qc.completed_at)
      from public.quest_completions qc join public.quests q on q.id = qc.quest_id
      where qc.user_id = v_uid), '[]'::jsonb),
    'quest_stop_completions', coalesce((
      select jsonb_agg(jsonb_build_object('quest_stop_id', s.quest_stop_id,
        'completed_at', s.completed_at) order by s.completed_at)
      from public.quest_stop_completions s where s.user_id = v_uid), '[]'::jsonb),
    'follows', coalesce((
      select jsonb_agg(jsonb_build_object('organization', o.name, 'created_at', f.created_at)
        order by f.created_at)
      from public.organization_follows f join public.organizations o on o.id = f.organization_id
      where f.user_id = v_uid), '[]'::jsonb),
    'notifications', coalesce((
      select jsonb_agg(jsonb_build_object('type', n.type, 'payload', n.payload,
        'read_at', n.read_at, 'created_at', n.created_at) order by n.created_at)
      from public.user_notifications n where n.user_id = v_uid), '[]'::jsonb)
  );
end;
$$;

-- ============================================================================================
-- delete_my_account
-- ============================================================================================

create function public.delete_my_account()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_id_text text;
  v_emails text[];
begin
  if v_uid is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  if exists (select 1 from public.user_roles r
             where r.user_id = v_uid and r.role in ('organizer', 'partner', 'admin')) then
    return jsonb_build_object('success', false, 'error', 'staff_account');
  end if;
  if exists (select 1 from public.organization_members m where m.user_id = v_uid) then
    return jsonb_build_object('success', false, 'error', 'staff_account');
  end if;
  if exists (select 1 from storage.objects o
             where o.owner_id = v_uid::text
                or (o.bucket_id = 'avatars' and (storage.foldername(o.name))[1] = v_uid::text)) then
    return jsonb_build_object('success', false, 'error', 'files_remain');
  end if;

  v_id_text := v_uid::text;
  select array_remove(array[
      (select lower(u.email) from auth.users u where u.id = v_uid),
      (select m.student_email from public.user_university_memberships m where m.user_id = v_uid),
      (select v.student_email from public.student_email_verifications v where v.user_id = v_uid)
    ], null)
  into v_emails;

  -- Cascades to profiles and every personal table (FKs: on delete cascade). Triggers on the
  -- cascaded rows run here too (audit of user_roles, RSVP counts).
  delete from auth.users where id = v_uid;

  -- Nothing in the audit log may still point at the person: as actor, as row, or inside the
  -- stored row images (user ids and e-mail addresses), including the rows written just now.
  delete from public.audit_log a
  where a.actor_id = v_uid
     or a.row_id = v_id_text
     or strpos(coalesce(a.old_data::text, ''), v_id_text) > 0
     or strpos(coalesce(a.new_data::text, ''), v_id_text) > 0
     or exists (select 1 from unnest(v_emails) e
                where strpos(lower(coalesce(a.old_data::text, '')), e) > 0
                   or strpos(lower(coalesce(a.new_data::text, '')), e) > 0);

  return jsonb_build_object('success', true);
end;
$$;

revoke execute on function public.export_my_data() from public, anon;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.export_my_data() to authenticated;
grant execute on function public.delete_my_account() to authenticated;
