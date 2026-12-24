-- pgTAP: account export and deletion (0006). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;

-- Helpers (each test file runs in its own transaction, so they are repeated per file).
create temp table fx (k text primary key, id uuid not null);
grant select on fx to anon, authenticated;
create function pg_temp.new_user(p_key text, p_roles public.app_role[] default '{}') returns uuid
language plpgsql as $$
declare
  v_id uuid := gen_random_uuid();
begin
  insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
          p_key || '@pgtap.test', jsonb_build_object('first_name', p_key));
  insert into public.user_roles (user_id, role) select v_id, r from unnest(p_roles) r on conflict do nothing;
  insert into fx values (p_key, v_id);
  return v_id;
end;
$$;
create function pg_temp.id(p_key text) returns uuid language sql stable as $$
  select id from fx where k = p_key
$$;
create function pg_temp.login(p_key text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', (select id from fx where k = p_key), 'role', 'authenticated')::text, true);
$$;

select plan(31);

select pg_temp.new_user('victim', '{student}');
select pg_temp.new_user('other', '{student}');
select pg_temp.new_user('filer', '{student}');
select pg_temp.new_user('orgz', '{organizer}');
select pg_temp.new_user('barista', '{partner}');
select pg_temp.new_user('boss', '{admin}');
select pg_temp.new_user('member', '{student}');
insert into public.cities (id, name, country_code) values ('pgtap', 'Pgtap', 'PL');
update public.profiles set city_id = 'pgtap' where id in (select id from fx);
insert into public.universities (id, city_id, name, short_name) values ('pgtap-u', 'pgtap', 'Uczelnia Testowa', 'UT');
insert into public.user_university_memberships (user_id, university_id, student_email, status) values
  (pg_temp.id('victim'), 'pgtap-u', 'victim.student@uczelnia.pgtap', 'pending'),
  (pg_temp.id('other'), 'pgtap-u', 'other.student@uczelnia.pgtap', 'pending');
-- Status updates write audit rows that contain the student e-mail.
update public.user_university_memberships set status = 'verified', verified_at = now()
where user_id in (pg_temp.id('victim'), pg_temp.id('other'));

insert into fx values ('org', gen_random_uuid()), ('cafe', gen_random_uuid()), ('venue', gen_random_uuid()),
  ('event', gen_random_uuid()), ('coffee', gen_random_uuid()), ('lemonade', gen_random_uuid()),
  ('done', gen_random_uuid()), ('hold', gen_random_uuid());
insert into public.organizations (id, kind, city_id, name) values
  (pg_temp.id('org'), 'institution', 'pgtap', 'Teatr'), (pg_temp.id('cafe'), 'partner', 'pgtap', 'Kawiarnia');
insert into public.organization_members values (pg_temp.id('cafe'), pg_temp.id('barista')),
  (pg_temp.id('org'), pg_temp.id('member'));
insert into public.venues (id, city_id, name, short_name, latitude, longitude)
  values (pg_temp.id('venue'), 'pgtap', 'Centrum Spotkania Kultur', 'CSK', 51.2470, 22.5487);
insert into public.events (id, organization_id, venue_id, title, category, starts_at, ends_at, status) values
  (pg_temp.id('event'), pg_temp.id('org'), pg_temp.id('venue'), 'Koncert', 'music', now() + interval '1 day', now() + interval '2 days', 'approved');
insert into public.event_rsvps (user_id, event_id, status) values
  (pg_temp.id('victim'), pg_temp.id('event'), 'going'), (pg_temp.id('other'), pg_temp.id('event'), 'going');
insert into public.check_ins (user_id, event_id, venue_id, distance_m, accuracy_m, xp_earned, tokens_earned)
  values (pg_temp.id('victim'), pg_temp.id('event'), pg_temp.id('venue'), 40, 10, 50, 5),
         (pg_temp.id('other'), pg_temp.id('event'), pg_temp.id('venue'), 30, 10, 50, 5);
select private.award(pg_temp.id(k), 50, 40, 'pgtap:start', 'admin', null, 'test') from unnest(array['victim', 'other']) k;
insert into public.rewards (id, organization_id, title, token_cost, stock, status) values
  (pg_temp.id('coffee'), pg_temp.id('cafe'), 'Kawa', 10, 5, 'approved'),
  (pg_temp.id('lemonade'), pg_temp.id('cafe'), 'Lemoniada', 10, 1, 'approved');
insert into public.reward_redemptions (id, user_id, reward_id, organization_id, code, token_cost, status, expires_at, confirmed_at, confirmed_by) values
  (pg_temp.id('done'), pg_temp.id('victim'), pg_temp.id('coffee'), pg_temp.id('cafe'), '918273', 10, 'confirmed', now(), now(), pg_temp.id('barista')),
  (pg_temp.id('hold'), pg_temp.id('victim'), pg_temp.id('lemonade'), pg_temp.id('cafe'), '564738', 10, 'pending', now() + interval '5 minutes', null, null);
insert into storage.objects (bucket_id, name, owner_id) values
  ('avatars', pg_temp.id('filer')::text || '/me.jpg', pg_temp.id('filer')::text);

-- ------------------------------------------------------------------------------------------
-- Grants
-- ------------------------------------------------------------------------------------------
select ok(not has_function_privilege('anon', 'public.export_my_data()', 'execute'), 'anon cannot export');
select ok(not has_function_privilege('anon', 'public.delete_my_account()', 'execute'), 'anon cannot delete');
select ok(has_function_privilege('authenticated', 'public.delete_my_account()', 'execute'), 'signed-in users can call delete');
select is((select array_agg(distinct coalesce(array_to_string(p.proconfig, ','), '')) from pg_proc p
           where p.proname in ('export_my_data', 'delete_my_account')), array['search_path=""'],
  'both functions pin search_path');

set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok($$select public.export_my_data()$$, '42501', null, 'export without a user: refused');
select is(public.delete_my_account() ->> 'error', 'not_authenticated', 'delete without a user: refused');

-- ------------------------------------------------------------------------------------------
-- Export: only the caller, no codes
-- ------------------------------------------------------------------------------------------
select pg_temp.login('victim');
create temp table doc as select public.export_my_data() as d;
select is((select d -> 'account' ->> 'email' from doc), 'victim@pgtap.test', 'export: own login e-mail');
select is((select d -> 'university' ->> 'student_email' from doc), 'victim.student@uczelnia.pgtap', 'export: own student e-mail');
select is((select jsonb_array_length(d -> 'check_ins') from doc), 1, 'export: own check-ins only');
select is((select jsonb_array_length(d -> 'rsvps') from doc), 1, 'export: own RSVPs only');
select is((select jsonb_array_length(d -> 'reward_redemptions') from doc), 2, 'export: own redemptions');
select ok((select strpos(d::text, '918273') = 0 and strpos(d::text, '564738') = 0 from doc), 'export: no reward codes');
select ok((select not (d -> 'reward_redemptions' -> 0 ? 'code') from doc), 'export: redemptions have no code field');
select ok((select strpos(d::text, pg_temp.id('other')::text) = 0 and strpos(d::text, 'other') = 0 from doc),
  'export: nothing about another student');
select ok((select strpos(d::text, pg_temp.id('barista')::text) = 0 from doc), 'export: not who confirmed');

-- ------------------------------------------------------------------------------------------
-- Delete: staff refused, files first, then everything personal is gone
-- ------------------------------------------------------------------------------------------
select pg_temp.login('orgz');
select is(public.delete_my_account() ->> 'error', 'staff_account', 'organizer: refused');
select pg_temp.login('barista');
select is(public.delete_my_account() ->> 'error', 'staff_account', 'partner: refused');
select pg_temp.login('boss');
select is(public.delete_my_account() ->> 'error', 'staff_account', 'admin: refused');
select pg_temp.login('member');
select is(public.delete_my_account() ->> 'error', 'staff_account', 'organization member: refused');
select pg_temp.login('filer');
select is(public.delete_my_account() ->> 'error', 'files_remain', 'files in Storage: refused until removed');

reset role;
select ok((select count(*) >= 2 from public.audit_log a
           where strpos(coalesce(a.new_data::text, ''), 'victim.student@uczelnia.pgtap') > 0
              or strpos(coalesce(a.new_data::text, ''), pg_temp.id('victim')::text) > 0),
  'before: the audit log names the user (role grant, student e-mail)');
set local role authenticated;
select pg_temp.login('victim');
select is(public.delete_my_account() ->> 'success', 'true', 'student: account deleted');
reset role;

select is((select count(*)::int from auth.users where id = pg_temp.id('victim')), 0, 'auth user gone');
select is((select count(*)::int from public.profiles where id = pg_temp.id('victim')), 0, 'profile gone');
select is((select count(*)::int from public.reward_redemptions where user_id = pg_temp.id('victim'))
        + (select count(*)::int from public.check_ins where user_id = pg_temp.id('victim'))
        + (select count(*)::int from public.xp_transactions where user_id = pg_temp.id('victim'))
        + (select count(*)::int from public.user_university_memberships where user_id = pg_temp.id('victim')), 0,
  'redemptions, check-ins, XP and membership gone');
select is((select count(*)::int from public.audit_log a
           where a.actor_id = pg_temp.id('victim') or a.row_id = pg_temp.id('victim')::text
              or strpos(coalesce(a.old_data::text, '') || coalesce(a.new_data::text, ''), pg_temp.id('victim')::text) > 0
              or strpos(coalesce(a.old_data::text, '') || coalesce(a.new_data::text, ''), 'victim') > 0), 0,
  'audit log: no id and no e-mail of the user left (also the rows written by the cascade)');
select ok((select count(*) > 0 from public.audit_log a where strpos(coalesce(a.new_data::text, ''), pg_temp.id('other')::text) > 0),
  'audit log: other people''s entries stay');
select is((select stock from public.rewards where id = pg_temp.id('coffee')), 5, 'confirmed redemption gone: stock unchanged');
select is(private.reward_stock_left(pg_temp.id('lemonade')), 1, 'pending hold gone: the item is free again');
select is((select going_count from public.events where id = pg_temp.id('event')), 1, 'RSVP count goes down');
select is((select count(*)::int from public.profiles where id = pg_temp.id('other')), 1, 'another student is untouched');

select * from finish();
rollback;
