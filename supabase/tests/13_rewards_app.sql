-- pgTAP: rewards in the app (0005): column privileges, my_rewards, my_redemption, cancel,
-- the rewritten start/confirm. Run: supabase test db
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

select plan(48);

select pg_temp.new_user('s1', '{student}');
select pg_temp.new_user('s2', '{student}');
select pg_temp.new_user('s3', '{student}');
select pg_temp.new_user('spam', '{student}');
select pg_temp.new_user('barista', '{partner}');
select pg_temp.new_user('barista_student', '{student,partner}');
insert into public.cities (id, name, country_code) values ('pgtap', 'Pgtap', 'PL');
update public.profiles set city_id = 'pgtap'
where id in (select id from fx);
insert into fx values ('cafe', gen_random_uuid()), ('far_cafe', gen_random_uuid()),
  ('coffee', gen_random_uuid()), ('cake', gen_random_uuid()), ('tea', gen_random_uuid()),
  ('gone', gen_random_uuid()), ('draft', gen_random_uuid()), ('ended', gen_random_uuid()),
  ('far', gen_random_uuid());
insert into public.organizations (id, kind, city_id, name, address) values
  (pg_temp.id('cafe'), 'partner', 'pgtap', 'Kawiarnia', 'ul. Testowa 1'),
  (pg_temp.id('far_cafe'), 'partner', 'lublin', 'Daleka', null);
insert into public.organization_members values
  (pg_temp.id('cafe'), pg_temp.id('barista')), (pg_temp.id('cafe'), pg_temp.id('barista_student'));
insert into public.rewards (id, organization_id, title, token_cost, stock, redeem_cooldown_days,
  available_until, status, rejection_reason) values
  (pg_temp.id('coffee'), pg_temp.id('cafe'), 'Kawa', 20, 1, 7, null, 'approved', 'secret note'),
  (pg_temp.id('cake'), pg_temp.id('cafe'), 'Ciasto', 30, null, 7, null, 'approved', null),
  (pg_temp.id('tea'), pg_temp.id('cafe'), 'Herbata', 10, null, 7, null, 'approved', null),
  (pg_temp.id('gone'), pg_temp.id('cafe'), 'Wycofana', 5, null, 7, null, 'approved', null),
  (pg_temp.id('draft'), pg_temp.id('cafe'), 'Szkic', 5, null, 7, null, 'pending', null),
  (pg_temp.id('ended'), pg_temp.id('cafe'), 'Skończona', 5, null, 7, current_date - 2, 'approved', null),
  (pg_temp.id('far'), pg_temp.id('far_cafe'), 'Inne miasto', 5, null, 7, null, 'approved', null);
select private.award(pg_temp.id(k), 0, 45, 'pgtap:start', 'admin', null, 'test')
from unnest(array['s1', 's2', 's3', 'barista_student']) k;

create temp table holds (k text primary key, id uuid, code text);
grant select, insert, update on holds to authenticated;

-- ------------------------------------------------------------------------------------------
-- Column privileges on rewards
-- ------------------------------------------------------------------------------------------
set local role authenticated;
select pg_temp.login('s1');
select throws_ok($$select rejection_reason from public.rewards$$, '42501', null, 'student: cannot read rejection_reason');
select throws_ok($$select reviewed_by from public.rewards$$, '42501', null, 'student: cannot read reviewed_by');
select throws_ok($$select created_by from public.rewards$$, '42501', null, 'student: cannot read created_by');
select lives_ok($$select id, title, token_cost, stock, status, available_days from public.rewards$$,
  'student: reads the columns the app needs');
select pg_temp.login('barista');
select throws_ok($$select rejection_reason from public.rewards$$, '42501', null, 'partner: rejection_reason not readable through the API either');
reset role;

-- ------------------------------------------------------------------------------------------
-- my_rewards: catalogue with own state
-- ------------------------------------------------------------------------------------------
set local role anon;
select throws_ok($$select * from public.my_rewards()$$, '42501', null, 'anon: cannot call my_rewards');
set local role authenticated;
select pg_temp.login('s1');
select results_eq($$select title from public.my_rewards()$$,
  $$values ('Wycofana'), ('Herbata'), ('Kawa'), ('Ciasto')$$,
  'my_rewards: approved, not ended, own city only, cheapest first');
select results_eq($$select partner_name, partner_address, stock_left, open_now, cooldown_until, active_redemption_id
  from public.my_rewards() where id = pg_temp.id('coffee')$$,
  $$values ('Kawiarnia'::text, 'ul. Testowa 1'::text, 1, true, null::timestamptz, null::uuid)$$,
  'my_rewards: partner, address, stock left, open, no cooldown, no hold');
select is((select stock_left from public.my_rewards() where id = pg_temp.id('cake')), null, 'unlimited stock: stock_left is null');

-- s1 holds the only coffee
insert into holds select 'coffee1', (r ->> 'redemption_id')::uuid, r ->> 'code'
from public.redeem_reward_start(pg_temp.id('coffee')) r;
select is((select active_redemption_id from public.my_rewards() where id = pg_temp.id('coffee')),
  (select id from holds where k = 'coffee1'), 'my_rewards: own active hold is shown');
select results_eq($$select status::text, reward_title, server_now is not null from public.my_redemption((select id from holds where k = 'coffee1'))$$,
  $$values ('pending', 'Kawa', true)$$, 'my_redemption: pending, title, server clock');
select pg_temp.login('s2');
select is((select stock_left from public.my_rewards() where id = pg_temp.id('coffee')), 0,
  'my_rewards: another student''s hold counts against the stock');
select is((select active_redemption_id from public.my_rewards() where id = pg_temp.id('coffee')), null,
  'my_rewards: another student''s hold is not shown as mine');
select is((select count(*) from public.my_redemption((select id from holds where k = 'coffee1')))::int, 0,
  'my_redemption: another student''s hold is invisible');
select is(public.redeem_reward_start(pg_temp.id('coffee')) ->> 'error', 'out_of_stock', 'the held last item cannot be started by others');

-- ------------------------------------------------------------------------------------------
-- cancel
-- ------------------------------------------------------------------------------------------
select is(public.redeem_reward_cancel((select id from holds where k = 'coffee1')) ->> 'error', 'not_found',
  'cancel: someone else''s hold is not found');
select pg_temp.login('s1');
select results_eq($$select tokens, tokens_available from public.get_my_profile()$$, $$values (45, 25)$$, 'hold blocks tokens');
select results_eq($$select r ->> 'success', r ->> 'status' from public.redeem_reward_cancel((select id from holds where k = 'coffee1')) r$$,
  $$values ('true', 'cancelled')$$, 'cancel: own pending hold cancelled');
select results_eq($$select r ->> 'success', r ->> 'status' from public.redeem_reward_cancel((select id from holds where k = 'coffee1')) r$$,
  $$values ('true', 'cancelled')$$, 'cancel again: same answer, nothing changes');
select results_eq($$select tokens, tokens_available from public.get_my_profile()$$, $$values (45, 45)$$, 'cancelled hold frees tokens');
select is((select status::text from public.my_redemption((select id from holds where k = 'coffee1'))), 'cancelled', 'my_redemption: cancelled');
select pg_temp.login('barista');
select is(public.redeem_reward_confirm((select code from holds where k = 'coffee1')) ->> 'error', 'invalid_code', 'a cancelled code cannot be confirmed');
select is((select cooldown_until from public.my_rewards() where id = pg_temp.id('coffee')), null, 'cancelled hold: my_rewards shows no cooldown');
select pg_temp.login('s2');
select is((select stock_left from public.my_rewards() where id = pg_temp.id('coffee')), 1, 'cancelled hold frees the item');
select is(public.redeem_reward_start(pg_temp.id('cake')) ->> 'success', 'true', 'cancelled hold frees the item for others too');
reset role;
update public.reward_redemptions set status = 'cancelled' where user_id = pg_temp.id('s2') and reward_id = pg_temp.id('cake');
set local role authenticated;
select pg_temp.login('s1');
insert into holds select 'coffee2', (r ->> 'redemption_id')::uuid, r ->> 'code'
from public.redeem_reward_start(pg_temp.id('coffee')) r;
select ok((select id from holds where k = 'coffee2') is not null, 'cancelled hold starts no cooldown: a new hold is possible');

-- ------------------------------------------------------------------------------------------
-- expiry
-- ------------------------------------------------------------------------------------------
reset role;
update public.reward_redemptions set expires_at = now() - interval '1 second' where id = (select id from holds where k = 'coffee2');
set local role authenticated;
select pg_temp.login('s1');
select results_eq($$select tokens, tokens_available from public.get_my_profile()$$, $$values (45, 45)$$,
  'tokens_available ignores holds past expires_at');
select is((select status::text from public.my_redemption((select id from holds where k = 'coffee2'))), 'expired',
  'my_redemption: pending past expires_at reads expired');
select is((select active_redemption_id from public.my_rewards() where id = pg_temp.id('coffee')), null, 'expired hold is no longer active');
select is((select cooldown_until from public.my_rewards() where id = pg_temp.id('coffee')), null, 'expired hold: my_rewards shows no cooldown');
select results_eq($$select r ->> 'success', r ->> 'status' from public.redeem_reward_cancel((select id from holds where k = 'coffee2')) r$$,
  $$values ('true', 'expired')$$, 'cancel on an expired hold: success, status expired');
select pg_temp.login('s2');
select is((select stock_left from public.my_rewards() where id = pg_temp.id('coffee')), 1, 'expired hold frees the item');
select pg_temp.login('s1');
insert into holds select 'coffee3', (r ->> 'redemption_id')::uuid, r ->> 'code'
from public.redeem_reward_start(pg_temp.id('coffee')) r;
select ok((select id from holds where k = 'coffee3') is not null, 'expired hold starts no cooldown: a new hold is possible');

-- ------------------------------------------------------------------------------------------
-- confirm: title, then cancel is refused; cooldown and stock after confirmation
-- ------------------------------------------------------------------------------------------
select pg_temp.login('barista');
select results_eq($$select r ->> 'success', r ->> 'reward_title' from public.redeem_reward_confirm((select code from holds where k = 'coffee3')) r$$,
  $$values ('true', 'Kawa')$$, 'confirm returns the reward title');
select pg_temp.login('s1');
select is(public.redeem_reward_cancel((select id from holds where k = 'coffee3')) ->> 'error', 'already_confirmed',
  'cancel after confirmation: refused');
select results_eq($$select tokens, tokens_available from public.get_my_profile()$$, $$values (25, 25)$$, 'tokens taken once');
select ok((select cooldown_until > now() + interval '6 days 23 hours' from public.my_rewards() where id = pg_temp.id('coffee')),
  'my_rewards: cooldown_until after a confirmed redemption');
select is((select stock_left from public.my_rewards() where id = pg_temp.id('coffee')), 0, 'my_rewards: stock used up');

-- ------------------------------------------------------------------------------------------
-- confirm: own code, withdrawn reward, opening hours ending during a valid code
-- ------------------------------------------------------------------------------------------
select pg_temp.login('barista_student');
insert into holds select 'own', (r ->> 'redemption_id')::uuid, r ->> 'code'
from public.redeem_reward_start(pg_temp.id('cake')) r;
select is(public.redeem_reward_confirm((select code from holds where k = 'own')) ->> 'error', 'own_code',
  'a partner cannot confirm their own code');
select results_eq($$select tokens, tokens_available from public.get_my_profile()$$, $$values (45, 15)$$,
  'own code: nothing taken, the hold stays');

select pg_temp.login('s3');
insert into holds select 'gone', (r ->> 'redemption_id')::uuid, r ->> 'code'
from public.redeem_reward_start(pg_temp.id('gone')) r;
reset role;
update public.rewards set status = 'rejected' where id = pg_temp.id('gone');
set local role authenticated;
select pg_temp.login('barista');
select results_eq($$select r ->> 'error', r ->> 'reward_title' from public.redeem_reward_confirm((select code from holds where k = 'gone')) r$$,
  $$values ('reward_unavailable', 'Wycofana')$$, 'withdrawn reward: own error code');
select pg_temp.login('s3');
select is((select status::text from public.my_redemption((select id from holds where k = 'gone'))), 'cancelled',
  'withdrawn reward: the hold is released');
select results_eq($$select tokens, tokens_available from public.get_my_profile()$$, $$values (45, 45)$$,
  'withdrawn reward: tokens free again');

select pg_temp.login('s2');
insert into holds select 'tea', (r ->> 'redemption_id')::uuid, r ->> 'code'
from public.redeem_reward_start(pg_temp.id('tea')) r;
reset role;
update public.rewards set available_until = current_date - 1 where id = pg_temp.id('tea');
set local role authenticated;
select is(public.redeem_reward_start(pg_temp.id('tea')) ->> 'code', (select code from holds where k = 'tea'),
  'window closed: start still returns the active code');
select is(public.redeem_reward_start(pg_temp.id('cake')) ->> 'error', null,
  'another reward can still be started');
reset role;
update public.reward_redemptions set status = 'cancelled' where user_id = pg_temp.id('s2') and reward_id = pg_temp.id('cake');
set local role authenticated;
select pg_temp.login('barista');
select is(public.redeem_reward_confirm((select code from holds where k = 'tea')) ->> 'success', 'true',
  'window closed during a valid code: confirmation still works');

-- ------------------------------------------------------------------------------------------
-- start is rate limited
-- ------------------------------------------------------------------------------------------
select pg_temp.login('spam');
select is((select count(*) from generate_series(1, 10) i
           where public.redeem_reward_start(pg_temp.id('draft')) ->> 'error' = 'reward_unavailable')::int,
  10, '10 starts within a minute are answered normally');
select is(public.redeem_reward_start(pg_temp.id('cake')) ->> 'error', 'rate_limited', '11th start within a minute: rate_limited');
reset role;

select * from finish();
rollback;
