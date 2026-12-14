-- pgTAP: security rules. Run: supabase test db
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

select plan(9);

select is_empty($$
  select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
$$, 'RLS is enabled on every public table');

select is_empty($$
  select table_name, privilege_type from information_schema.role_table_grants
  where table_schema = 'public' and grantee = 'anon'
$$, 'anon has no privileges on any public table');

select is_empty($$
  select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private') and has_function_privilege('anon', p.oid, 'execute')
$$, 'anon cannot execute any public or private function');

select is_empty($$
  select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private') and p.prosecdef
    and not coalesce('search_path=""' = any (p.proconfig), false)
$$, 'every SECURITY DEFINER function pins search_path to an empty string');

select is_empty($$
  select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private')
    and has_function_privilege('public', p.oid, 'execute')
$$, 'no function is executable by PUBLIC');

select ok(not has_schema_privilege('anon', 'private', 'usage'), 'anon has no access to the private schema');

select is_empty($$
  select f from unnest(array[
    'private.award(uuid,integer,integer,text,text,uuid,text)',
    'private.progress_quests(uuid,uuid,uuid)',
    'private.qr_payload(text,uuid,bigint,bytea)',
    'private.qr_check(text,uuid,text,bytea)',
    'private.hit_rate_limit(text,uuid,integer)',
    'private.check_in_fail(uuid,text,uuid,text,jsonb)',
    'private.handle_new_user()',
    'private.write_audit()',
    'private.hit_rate_limit_per(text,uuid,integer,text)',
    'private.try_verify_with_login_email(uuid,text)',
    'private.university_for_email(text)',
    'private.is_student_email_taken(text,uuid)',
    'private.student_email_code_hash(uuid,text)',
    'public.issue_student_email_code(uuid,text)'
  ]) f where has_function_privilege('authenticated', f::regprocedure, 'execute')
$$, 'authenticated cannot call internal functions');

select is_empty($$
  select table_name from information_schema.role_table_grants
  where table_schema = 'public' and grantee = 'authenticated'
    and table_name in ('event_secrets', 'venue_secrets', 'check_in_attempts', 'rate_limits',
                       'student_email_verifications')
$$, 'secrets and rate-limit tables have no grants for authenticated');

select is_empty($$
  select column_name from information_schema.columns
  where table_schema = 'public' and table_name in ('check_ins', 'check_in_attempts')
    and column_name ~ '(lat|lng|lon)'
$$, 'check-ins store no coordinates');

select * from finish();
rollback;
