-- pgTAP: onboarding (age, completion) and university membership verified by e-mail. Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;

-- Helpers (each test file runs in its own transaction, so they are repeated per file).
create temp table fx (k text primary key, id uuid not null);
grant select on fx to anon, authenticated, service_role;
-- p_email: login e-mail; p_meta: sign-up metadata (first_name, age_confirmed, ...)
create function pg_temp.new_user(p_key text, p_email text, p_meta jsonb, p_confirmed boolean default false)
returns uuid language plpgsql as $$
declare
  v_id uuid := gen_random_uuid();
begin
  insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, email_confirmed_at)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
          p_email, p_meta, case when p_confirmed then now() end);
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
-- What the student-email-code Edge Function does with the service_role key.
create function pg_temp.issue(p_key text, p_email text) returns jsonb language plpgsql as $$
declare
  v_claims text := current_setting('request.jwt.claims', true);
  v_result jsonb;
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  v_result := public.issue_student_email_code(pg_temp.id(p_key), p_email);
  perform set_config('request.jwt.claims', coalesce(v_claims, ''), true);
  return v_result;
end;
$$;
create temp table codes (k text primary key, code text not null);
grant select on codes to authenticated;
create function pg_temp.issue_and_keep(p_key text, p_email text) returns jsonb language plpgsql as $$
declare
  v_result jsonb := pg_temp.issue(p_key, p_email);
begin
  if v_result ->> 'code' is not null then
    insert into codes values (p_key, v_result ->> 'code')
    on conflict (k) do update set code = excluded.code;
  end if;
  return v_result;
end;
$$;
create function pg_temp.code(p_key text) returns text language sql stable as $$
  select code from codes where k = p_key
$$;
create function pg_temp.wrong_code(p_key text) returns text language sql stable as $$
  select lpad(((code::int + 1) % 1000000)::text, 6, '0') from codes where k = p_key
$$;
create function pg_temp.membership(p_key text) returns text language sql stable security definer as $$
  select coalesce(status::text, 'none') || ':' || coalesce(university_id, '-') || ':' || coalesce(student_email, '-')
  from (select 1) x
  left join public.user_university_memberships m on m.user_id = pg_temp.id(p_key)
$$;

select plan(45);

-- Fixtures (as postgres)
insert into public.universities (id, city_id, name, short_name) values
  ('pgtap-u', 'lublin', 'Pgtap U', 'PU'),
  ('pgtap-v', 'lublin', 'Pgtap V', 'PV');
insert into public.university_email_domains (university_id, domain) values
  ('pgtap-u', 'pgtap-u.edu.pl'),
  ('pgtap-v', 'pgtap-v.edu.pl');

select pg_temp.new_user('form', 'form@gmail.test', '{"first_name": "Ola", "age_confirmed": true}', true);
select pg_temp.new_user('oauth', 'oauth@gmail.test', '{"full_name": "Kuba Nowak"}', true);
select pg_temp.new_user('fake_age', 'fake@gmail.test', '{"first_name": "X", "age_confirmed": "yes"}', true);
select pg_temp.new_user('alumna', 'ala@student.pgtap-u.edu.pl', '{"first_name": "Ala"}', false);
select pg_temp.new_user('plain', 'plain@gmail.test', '{"first_name": "Jan"}', true);
select pg_temp.new_user('rival', 'rival@gmail.test', '{"first_name": "Ewa"}', true);
select pg_temp.new_user('spammer', 'spam@gmail.test', '{"first_name": "Spam"}', true);
select pg_temp.new_user('guesser', 'guess@gmail.test', '{"first_name": "Zgadywacz"}', true);
select pg_temp.new_user('admin', 'admin@gmail.test', '{"first_name": "Admin"}', true);
insert into public.user_roles (user_id, role) values (pg_temp.id('admin'), 'admin');

-- ---------------------------------------------------------------------------- age and onboarding
select isnt((select age_confirmed_at from public.profiles where id = pg_temp.id('form')), null,
  'sign-up form with age_confirmed sets age_confirmed_at');
select is((select age_confirmed_at from public.profiles where id = pg_temp.id('oauth')), null,
  'OAuth sign-up has no age confirmation yet');
select is((select age_confirmed_at from public.profiles where id = pg_temp.id('fake_age')), null,
  'only a literal true counts as age confirmation');

set local role authenticated;
select pg_temp.login('oauth');
select throws_ok($$update public.profiles set age_confirmed_at = now() where id = auth.uid()$$, '42501', null,
  'cannot set age_confirmed_at directly');
select throws_ok($$update public.profiles set onboarding_completed_at = now() where id = auth.uid()$$, '42501', null,
  'cannot set onboarding_completed_at directly');
select is(public.complete_onboarding() ->> 'error', 'age_not_confirmed', 'onboarding needs the age confirmation');
select is(public.confirm_age() ->> 'success', 'true', 'confirm_age works');
select is(public.complete_onboarding() ->> 'error', 'name_missing', 'onboarding needs a first name');
update public.profiles set first_name = 'Kuba' where id = auth.uid();
select is(public.complete_onboarding() ->> 'success', 'true', 'onboarding completes');
select ok((select onboarding_completed_at is not null and age_confirmed_at is not null
           from public.profiles where id = auth.uid()), 'both timestamps are set');
select is(public.confirm_age() ->> 'success', 'true', 'confirm_age is idempotent');
select pg_temp.login('form');
select is((select count(*) from public.profiles where onboarding_completed_at is not null)::int, 0,
  'another user does not see someone else''s onboarding');
reset role;

-- ---------------------------------------------------------------------------- login e-mail
set local role authenticated;
select pg_temp.login('alumna');
select is(public.claim_university_from_login_email() ->> 'error', 'no_match',
  'unconfirmed login e-mail does not verify the university');
reset role;
update auth.users set email_confirmed_at = now() where id = pg_temp.id('alumna');
set local role authenticated;
select pg_temp.login('alumna');
select is(public.claim_university_from_login_email() ->> 'university_id', 'pgtap-u',
  'confirmed login e-mail on a university subdomain fills in the university');
select is(pg_temp.membership('alumna'), 'verified:pgtap-u:ala@student.pgtap-u.edu.pl',
  'membership is verified with the login e-mail');
select is(public.claim_university_from_login_email() ->> 'error', 'already_verified', 'claiming twice is refused');
select is(public.set_my_university('pgtap-u') ->> 'status', 'verified', 'picking the same university keeps verified');
select pg_temp.login('plain');
select is(public.claim_university_from_login_email() ->> 'error', 'no_match', 'gmail matches no university');

-- ---------------------------------------------------------------------------- picking a university
select is(public.set_my_university('nope') ->> 'error', 'unknown_university', 'unknown university is refused');
select is(public.set_my_university('pgtap-u') ->> 'status', 'pending', 'picked university starts unverified');
select is(pg_temp.membership('plain'), 'pending:pgtap-u:-', 'no student e-mail yet');
select is(public.set_my_university(null) ->> 'success', 'true', '"Nie studiuję" works');
select is(pg_temp.membership('plain'), 'none:-:-', '"Nie studiuję" removes the membership');
reset role;

-- ---------------------------------------------------------------------------- student e-mail code
select is(pg_temp.issue('plain', 'jan@pgtap-u.edu.pl') ->> 'error', 'no_university', 'a code needs a university first');
set local role authenticated;
select pg_temp.login('plain');
select public.set_my_university('pgtap-u');
reset role;
select is(pg_temp.issue('plain', 'jan@pgtap-v.edu.pl') ->> 'error', 'email_domain_mismatch', 'e-mail must match the university');
select is(pg_temp.issue('plain', 'not-an-email') ->> 'error', 'invalid_email', 'malformed e-mail is refused');
select is(pg_temp.issue('plain', 'ala@student.pgtap-u.edu.pl') ->> 'error', 'email_taken',
  'an e-mail verified by another account is refused');
select matches(pg_temp.issue_and_keep('plain', ' Jan@PGTAP-U.edu.pl ') ->> 'code', '^[0-9]{6}$', 'issues a 6-digit code');
select is((select student_email from public.student_email_verifications where user_id = pg_temp.id('plain')),
  'jan@pgtap-u.edu.pl', 'e-mail is normalised');
select isnt((select code_hash from public.student_email_verifications where user_id = pg_temp.id('plain')),
  convert_to(pg_temp.code('plain'), 'UTF8'), 'the code is stored only as a hash');

set local role service_role;
select set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
select is(public.issue_student_email_code(pg_temp.id('rival'), 'x@pgtap-u.edu.pl') ->> 'error', 'no_university',
  'service_role can call issue_student_email_code');
reset role;

set local role authenticated;
select pg_temp.login('plain');
select results_eq($$select public.verify_student_email_code(pg_temp.wrong_code('plain')) - 'success'$$,
  $$values ('{"error": "invalid_code", "attempts_left": 4}'::jsonb)$$, 'wrong code is refused with tries left');
select is(public.verify_student_email_code(pg_temp.code('plain')) ->> 'status', 'verified', 'right code verifies');
select is(pg_temp.membership('plain'), 'verified:pgtap-u:jan@pgtap-u.edu.pl', 'membership has the student e-mail');
select is(public.verify_student_email_code(pg_temp.code('plain')) ->> 'error', 'no_pending_code', 'a code works once');
reset role;

-- One student e-mail, one account – also when two accounts race for it.
set local role authenticated;
select pg_temp.login('rival');
select public.set_my_university('pgtap-u');
reset role;
select is(pg_temp.issue('rival', 'jan@pgtap-u.edu.pl') ->> 'error', 'email_taken', 'taken e-mail gets no code');
select pg_temp.issue_and_keep('rival', 'ewa@pgtap-u.edu.pl');
update public.user_university_memberships set student_email = 'ewa@pgtap-u.edu.pl', status = 'verified'
  where user_id = pg_temp.id('plain');
set local role authenticated;
select pg_temp.login('rival');
select is(public.verify_student_email_code(pg_temp.code('rival')) ->> 'error', 'email_taken',
  'e-mail verified elsewhere in the meantime is refused');
reset role;

-- Changing the university drops the pending code.
select pg_temp.issue_and_keep('rival', 'ewa2@pgtap-u.edu.pl');
set local role authenticated;
select pg_temp.login('rival');
select public.set_my_university('pgtap-v');
select is(public.verify_student_email_code(pg_temp.code('rival')) ->> 'error', 'no_pending_code',
  'switching university cancels the code');
reset role;

-- Limits: 3 sends per hour, 5 tries per code, 15 minutes.
set local role authenticated;
select pg_temp.login('spammer');
select public.set_my_university('pgtap-u');
reset role;
select pg_temp.issue('spammer', 's1@pgtap-u.edu.pl');
select pg_temp.issue('spammer', 's2@pgtap-u.edu.pl');
select is(pg_temp.issue('spammer', 's3@pgtap-u.edu.pl') ->> 'success', 'true', 'third code in an hour is sent');
select is(pg_temp.issue('spammer', 's4@pgtap-u.edu.pl') ->> 'error', 'rate_limited', 'fourth code in an hour is refused');

set local role authenticated;
select pg_temp.login('guesser');
select public.set_my_university('pgtap-u');
reset role;
select pg_temp.issue_and_keep('guesser', 'g@pgtap-u.edu.pl');
set local role authenticated;
select pg_temp.login('guesser');
select public.verify_student_email_code(pg_temp.wrong_code('guesser')) from generate_series(1, 4);
select is(public.verify_student_email_code(pg_temp.wrong_code('guesser')) ->> 'error', 'too_many_attempts',
  'fifth wrong try burns the code');
select is(public.verify_student_email_code(pg_temp.code('guesser')) ->> 'error', 'no_pending_code',
  'the right code no longer works after five wrong tries');
reset role;
select pg_temp.issue_and_keep('guesser', 'g@pgtap-u.edu.pl');
update public.student_email_verifications set expires_at = now() - interval '1 second'
  where user_id = pg_temp.id('guesser');
set local role authenticated;
select pg_temp.login('guesser');
select is(public.verify_student_email_code(pg_temp.code('guesser')) ->> 'error', 'code_expired', 'expired code is refused');
reset role;

-- ---------------------------------------------------------------------------- admin override
set local role authenticated;
select pg_temp.login('admin');
update public.user_university_memberships set status = 'rejected' where user_id = pg_temp.id('alumna');
reset role;
select is(pg_temp.membership('alumna'), 'rejected:pgtap-u:ala@student.pgtap-u.edu.pl', 'admin changes the status');
select ok(exists (
  select 1 from public.audit_log
  where table_name = 'user_university_memberships' and actor_id = pg_temp.id('admin')
    and old_data ->> 'status' = 'verified' and new_data ->> 'status' = 'rejected'
), 'the change is in audit_log');

select * from finish();
rollback;
