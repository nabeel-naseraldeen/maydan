-- Checks for the friends migration. Everything runs in a transaction that is rolled back.
-- Success prints "friends checks passed".
begin;

create or replace function pg_temp.as_user(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAILED: %', what; end if;
end $$;

set local role authenticated;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select public.friends_hello('هدى') as code_a \gset
select pg_temp.check(:'code_a' ~ '^[A-Z2-9]{6}$', 'a friend code');
select pg_temp.check(public.friends_hello('هدى') = :'code_a', 'the code stays the same');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select public.friends_hello('علي') as code_b \gset
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f3');
select public.friends_hello('سارة');

-- tables are closed
do $$ begin
  perform 1 from public.profiles;
  raise exception 'FAILED: profiles readable';
exception when insufficient_privilege then null;
end $$;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.check(public.add_friend('nope99') = 'not_found', 'unknown code');
select pg_temp.check(public.add_friend(:'code_a') = 'self', 'not yourself');
select pg_temp.check(public.add_friend(lower(:'code_b')) = 'ok', 'add by code');
select pg_temp.check(public.add_friend(:'code_b') = 'already', 'only once');
select pg_temp.check((select count(*) from public.friends_list()) = 1, 'a sees b');
select pg_temp.check((select online from public.friends_list()), 'b is online');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select pg_temp.check((select name from public.friends_list()) = 'هدى', 'b sees a');

-- invites: only to a friend, only to my free room
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select public.create_room('FAAA', '{}');
select pg_temp.check(public.send_invite('00000000-0000-0000-0000-0000000000f2', 'FAAA', 'hand'), 'invite a friend');
select pg_temp.check(not public.send_invite('00000000-0000-0000-0000-0000000000f3', 'FAAA', 'hand'), 'not a friend');
select pg_temp.check(not public.send_invite('00000000-0000-0000-0000-0000000000f2', 'ZZZZ', 'hand'), 'not my room');
select pg_temp.check(public.send_invite('00000000-0000-0000-0000-0000000000f2', 'FAAA', 'hand'), 'invite again');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select pg_temp.check((select count(*) from public.my_invites()) = 1, 'one invite, the newest');
select pg_temp.check((select from_name || room || game from public.my_invites()) = 'هدىFAAAhand', 'invite details');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f3');
select pg_temp.check((select count(*) from public.my_invites()) = 0, 'others see none');

-- joining fills the seat: the invite goes away; results and head-to-head
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select public.join_room('FAAA');
select pg_temp.check((select count(*) from public.my_invites()) = 0, 'room full: no invite');
select pg_temp.check(not public.record_match('FAAA', 'hand', 1::smallint), 'guest cannot record');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.check(public.record_match('FAAA', 'hand', 1::smallint), 'host records');
select pg_temp.check(not public.record_match('FAAA', 'hand', 0::smallint), 'one result a minute');
select pg_temp.check((select wins = 0 and losses = 1 from public.friends_list()), 'a lost to b');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select pg_temp.check((select wins = 1 and losses = 0 from public.friends_list()), 'b beat a');

-- add from a shared room
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f3');
select public.create_room('FBBB', '{}');
select pg_temp.check(public.add_room_friend('FBBB') = 'not_found', 'nobody else in the room');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select public.join_room('FBBB');
select pg_temp.check(public.add_room_friend('FBBB') = 'ok', 'add the other player');
select pg_temp.check(public.add_room_friend('FAAA') = 'already', 'already friends');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.check(public.add_room_friend('FBBB') = 'not_found', 'not seated there');

-- remove
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select public.remove_friend('00000000-0000-0000-0000-0000000000f3');
select pg_temp.check((select count(*) from public.friends_list()) = 1, 'removed');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f3');
select pg_temp.check((select count(*) from public.friends_list()) = 0, 'removed both ways');

select 'friends checks passed';
rollback;
