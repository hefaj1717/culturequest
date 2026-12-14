-- pgTAP: xp tampering. Run: supabase test db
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
-- Use as: set local role authenticated; select pg_temp.login('student');  Back: reset role;
create function pg_temp.login(p_key text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', (select id from fx where k = p_key), 'role', 'authenticated')::text, true);
$$;

select plan(15);

select pg_temp.new_user('student', '{student}');
insert into public.universities (id, city_id, name, short_name) values ('pgtap-u', 'lublin', 'Pgtap U', 'PU');

set local role authenticated;
select pg_temp.login('student');

select throws_ok($$update public.profiles set xp = 99999 where id = auth.uid()$$, '42501', null, 'cannot set own xp');
select throws_ok($$update public.profiles set tokens = 99999 where id = auth.uid()$$, '42501', null, 'cannot set own tokens');
select throws_ok($$insert into public.xp_transactions (user_id, amount, balance_after, source_key, source_type, reason) values (auth.uid(), 5000, 5000, 'x', 'admin', 'x')$$, '42501', null, 'cannot write the xp ledger');
select throws_ok($$insert into public.token_transactions (user_id, amount, balance_after, source_key, source_type, reason) values (auth.uid(), 500, 500, 'x', 'admin', 'x')$$, '42501', null, 'cannot write the token ledger');
select throws_ok($$select private.award(auth.uid(), 5000, 500, 'hack', 'admin', null, 'hack')$$, '42501', null, 'cannot call private.award');
select throws_ok($$select private.progress_quests(auth.uid(), gen_random_uuid(), null)$$, '42501', null, 'cannot call private.progress_quests');
select throws_ok($$select private.qr_payload('e', gen_random_uuid(), 1, '\x00'::bytea)$$, '42501', null, 'cannot mint QR payloads');
select throws_ok($$select private.hit_rate_limit('x', auth.uid(), 1)$$, '42501', null, 'cannot touch rate limits');
select throws_ok($$insert into public.user_roles (user_id, role) values (auth.uid(), 'admin')$$, '42501', null, 'cannot grant self admin');
select throws_ok($$select public.award_user_xp(100, 'x', 'x')$$, '42883', null, 'the legacy award_user_xp RPC does not exist');

select is(public.set_my_university('pgtap-u', 'me@gmail.com') ->> 'error', 'email_domain_mismatch', 'university needs a matching email domain');
reset role;
insert into public.university_email_domains (university_id, domain) values ('pgtap-u', 'pgtap.edu.pl');
set local role authenticated;
select is(public.set_my_university('pgtap-u', 'Me@Student.Pgtap.edu.pl') ->> 'status', 'pending', 'membership starts as pending');
update public.user_university_memberships set status = 'verified', verified_at = now() where user_id = auth.uid();
select is((select status::text from public.user_university_memberships where user_id = auth.uid()), 'pending', 'cannot verify own membership');

select results_eq($$select xp, tokens from public.profiles where id = auth.uid()$$, $$values (0, 0)$$, 'xp and tokens unchanged');
reset role;
select is((select count(*) from public.xp_transactions where user_id = pg_temp.id('student'))::int, 0, 'no xp transactions');

select * from finish();
rollback;
