-- Checks for the learned-words migration. Everything runs in a transaction that is rolled back.
-- Success prints "learned words checks passed".
begin;

create or replace function pg_temp.as_user(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAILED: %', what; end if;
end $$;

set local role authenticated;

-- three hosts, each with a guest
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select public.create_room('WAAA', '{}');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select public.create_room('WBBB', '{}');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select public.create_room('WCCC', '{}');
select public.create_room('WDDD', '{}');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select public.join_room('WAAA'), public.join_room('WBBB'), public.join_room('WCCC');

select pg_temp.check(not public.learn_word('WAAA', 'food', 'مطازيز'), 'guest cannot vote');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select pg_temp.check(not public.learn_word('WDDD', 'food', 'مطازيز'), 'no vote before a guest joined');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check(public.learn_word('WAAA', 'food', 'مطازيز'), 'host votes');
select pg_temp.check(not public.learn_word('WAAA', 'food', 'مطازيز'), 'one vote per host');
select pg_temp.check(not public.learn_word('WAAA', 'food', 'pizza'), 'only Arabic words');
select pg_temp.check(not public.learn_word('WAAA', 'cars', 'سيارة'), 'only known categories');
select pg_temp.check(not public.learn_word('WBBB', 'food', 'سيارة'), 'only the host of that room');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select pg_temp.check(public.learn_word('WBBB', 'food', 'مطازيز'), 'second host votes');
select pg_temp.check((select count(*) from public.learned_words()) = 0, 'two votes are not enough');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
select pg_temp.check(public.learn_word('WCCC', 'food', 'مطازيز'), 'third host votes');
select pg_temp.check((select count(*) from public.learned_words() where word = 'مطازيز') = 1, 'learned after three hosts');

do $$ begin
  perform * from public.word_votes;
  raise exception 'FAILED: players can read votes directly';
exception when insufficient_privilege then null;
end $$;

reset role;
set local role anon;
select pg_temp.check((select count(*) from public.learned_words()) = 1, 'anyone can read learned words');
reset role;

select 'learned words checks passed' as result;
rollback;
