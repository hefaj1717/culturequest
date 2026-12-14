-- pgTAP: rewards. Run: supabase test db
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

select plan(29);

select pg_temp.new_user('student', '{student}');
select pg_temp.new_user('student2', '{student}');
select pg_temp.new_user('student3', '{student}');
select pg_temp.new_user('poor', '{student}');
select pg_temp.new_user('partner', '{student,partner}');
select pg_temp.new_user('partner_spam', '{student,partner}');
select pg_temp.new_user('other_partner', '{student,partner}');
insert into public.cities (id, name, country_code) values ('pgtap', 'Pgtap', 'PL');
insert into fx values ('cafe', gen_random_uuid()), ('other_cafe', gen_random_uuid()),
  ('coffee', gen_random_uuid()), ('cake', gen_random_uuid()), ('hidden', gen_random_uuid());
insert into public.organizations (id, kind, city_id, name) values
  (pg_temp.id('cafe'), 'partner', 'pgtap', 'Kawiarnia'), (pg_temp.id('other_cafe'), 'partner', 'pgtap', 'Inna');
insert into public.organization_members values
  (pg_temp.id('cafe'), pg_temp.id('partner')), (pg_temp.id('cafe'), pg_temp.id('partner_spam')),
  (pg_temp.id('other_cafe'), pg_temp.id('other_partner'));
insert into public.rewards (id, organization_id, title, token_cost, stock, redeem_cooldown_days, status) values
  (pg_temp.id('coffee'), pg_temp.id('cafe'), 'Kawa', 20, 2, 7, 'approved'),
  (pg_temp.id('cake'), pg_temp.id('cafe'), 'Ciasto', 30, null, 7, 'approved'),
  (pg_temp.id('hidden'), pg_temp.id('cafe'), 'Ukryta', 5, null, 7, 'pending');
select private.award(pg_temp.id(k), 0, 45, 'pgtap:start', 'admin', null, 'test')
from unnest(array['student', 'student2', 'student3']) k;
select private.award(pg_temp.id('poor'), 0, 10, 'pgtap:start', 'admin', null, 'test');

create temp table codes (k text primary key, code text);
grant select, insert, update on codes to authenticated;

set local role authenticated;

select pg_temp.login('poor');
select is(public.redeem_reward_start(pg_temp.id('coffee')) ->> 'error', 'insufficient_tokens', 'not enough tokens: rejected');

select pg_temp.login('student');
select is(public.redeem_reward_start(pg_temp.id('hidden')) ->> 'error', 'reward_unavailable', 'unapproved reward: rejected');
insert into codes select 'student', r ->> 'code' from public.redeem_reward_start(pg_temp.id('coffee')) r;
select matches((select code from codes where k = 'student'), '^[0-9]{6}$', 'start: 6-digit code issued');
select results_eq($$select tokens, tokens_available from public.get_my_profile()$$, $$values (45, 25)$$, 'tokens held, not taken yet');
select is(public.redeem_reward_start(pg_temp.id('coffee')) ->> 'code', (select code from codes where k = 'student'), 'second start returns the same active hold');
select is(public.redeem_reward_start(pg_temp.id('cake')) ->> 'error', 'insufficient_tokens', 'two redemptions at once: held tokens cannot be spent twice');
select is((select count(*) from public.reward_redemptions where user_id = auth.uid())::int, 1, 'only one hold exists');
select is(public.redeem_reward_confirm((select code from codes where k = 'student')) ->> 'error', 'not_allowed', 'a student cannot confirm');

select pg_temp.login('other_partner');
select is(public.redeem_reward_confirm((select code from codes where k = 'student')) ->> 'error', 'invalid_code', 'another partner cannot confirm the code');

select pg_temp.login('partner');
select is(public.redeem_reward_confirm('000000') ->> 'error', 'invalid_code', 'wrong code: rejected');
select is(public.redeem_reward_confirm('12ab') ->> 'error', 'invalid_code', 'malformed code: rejected');
select results_eq($$select (r ->> 'success')::boolean, r ->> 'reward_title', (r ->> 'token_cost')::int
  from public.redeem_reward_confirm((select code from codes where k = 'student')) r$$,
  $$values (true, 'Kawa', 20)$$, 'partner confirms the code');
select is(public.redeem_reward_confirm((select code from codes where k = 'student')) ->> 'error', 'invalid_code', 'a confirmed code cannot be used again');

select pg_temp.login('student');
select results_eq($$select tokens, tokens_available from public.get_my_profile()$$, $$values (25, 25)$$, 'tokens taken for good after confirmation');
select results_eq($$select amount, balance_after from public.token_transactions where user_id = auth.uid() and amount < 0$$,
  $$values (-20, 25)$$, 'spend recorded in the token ledger');
select results_eq($$select (r ->> 'success')::boolean, r ->> 'error', (r ->> 'available_at')::timestamptz > now() + interval '6 days 23 hours'
  from public.redeem_reward_start(pg_temp.id('coffee')) r$$,
  $$values (false, 'cooldown', true)$$, 'same reward again within 7 days: rejected with the date it opens');
select is(public.redeem_reward_start(pg_temp.id('cake')) ->> 'error', 'insufficient_tokens', 'another reward still needs enough tokens');
reset role;
select is((select stock from public.rewards where id = pg_temp.id('coffee')), 1, 'stock decremented on confirmation');

-- the hold expires after 5 minutes: tokens are free again, the code is dead
set local role authenticated;
select pg_temp.login('student2');
insert into codes select 'student2', r ->> 'code' from public.redeem_reward_start(pg_temp.id('cake')) r;
select ok((select expires_at between now() + interval '4 minutes 59 seconds' and now() + interval '5 minutes 1 second'
           from public.reward_redemptions where user_id = auth.uid()), 'hold lasts 5 minutes');
reset role;
update public.reward_redemptions set expires_at = now() - interval '1 second' where user_id = pg_temp.id('student2');
set local role authenticated;
select results_eq($$select tokens, tokens_available from public.get_my_profile()$$, $$values (45, 45)$$, 'expired hold no longer blocks tokens');
select pg_temp.login('partner');
select is(public.redeem_reward_confirm((select code from codes where k = 'student2')) ->> 'error', 'code_expired', 'expired code: rejected even though still pending');
reset role;
select is((select tokens from public.profiles where id = pg_temp.id('student2')), 45, 'no tokens taken for the expired code');
set local role authenticated;
select pg_temp.login('student2');
select is(public.redeem_reward_start(pg_temp.id('cake')) ->> 'success', 'true', 'a new hold can be started after expiry');
reset role;
select is((select status::text from public.reward_redemptions where user_id = pg_temp.id('student2') order by created_at, expires_at limit 1),
  'expired', 'old hold marked expired');

-- stock: one left, held by student2's coffee start; student3 gets out_of_stock
set local role authenticated;
select pg_temp.login('student2');
select is(public.redeem_reward_start(pg_temp.id('coffee')) ->> 'error', 'insufficient_tokens', 'student2 has 45 tokens, 30 held: coffee (20) not affordable');
reset role;
update public.reward_redemptions set expires_at = now() - interval '1 second' where user_id = pg_temp.id('student2');
set local role authenticated;
select is(public.redeem_reward_start(pg_temp.id('coffee')) ->> 'success', 'true', 'student2 holds the last coffee');
select pg_temp.login('student3');
select is(public.redeem_reward_start(pg_temp.id('coffee')) ->> 'error', 'out_of_stock', 'no stock left while the last item is held');

-- confirmation attempts are limited per partner member (code guessing)
select pg_temp.login('partner_spam');
select is((select count(*) from generate_series(1, 20) i
           where public.redeem_reward_confirm(lpad(i::text, 6, '9')) ->> 'error' = 'invalid_code')::int,
  20, '20 confirmation attempts are answered normally');
select is(public.redeem_reward_confirm('123456') ->> 'error', 'rate_limited', '21st attempt within a minute: rate_limited');
reset role;

select * from finish();
rollback;
