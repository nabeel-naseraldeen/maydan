-- Checks for the rooms migration (task 5.2). Run against a database with the migration applied,
-- e.g. in the Supabase SQL editor. Everything runs in a transaction that is rolled back.
-- Any failed check raises an exception; success prints "rooms checks passed".
begin;

create or replace function pg_temp.as_user(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAILED: %', what; end if;
end $$;

set local role authenticated;

-- host creates, code is reserved
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check(public.create_room('TEST', '{"phase":"categories"}'), 'host can create room');
select pg_temp.check(not public.create_room('TEST', '{}'), 'active code cannot be reused');
select pg_temp.check((select count(*) from public.rooms where code = 'TEST') = 1, 'host reads own room');

-- guest joins case-insensitively and can read; cannot write state
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.check(public.join_room('test')->>'status' = 'ok', 'guest joins with lowercase code');
select pg_temp.check((public.join_room('TEST')->>'seat')::int = 1, 'guest re-join keeps seat 1');
select pg_temp.check((select count(*) from public.rooms where code = 'TEST') = 1, 'guest reads room');
select pg_temp.check(public.can_use_room_channel('room:TEST'), 'guest can use room channel');
with u as (update public.rooms set state = '{"x":1}' where code = 'TEST' returning 1)
select pg_temp.check((select count(*) from u) = 0, 'guest cannot update state');

-- outsider: no read, no write, join refused as full, no channel access
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c3');
select pg_temp.check((select count(*) from public.rooms where code = 'TEST') = 0, 'outsider cannot read room');
with u as (update public.rooms set state = '{}' where code = 'TEST' returning 1)
select pg_temp.check((select count(*) from u) = 0, 'outsider cannot update room');
select pg_temp.check(public.join_room('TEST')->>'status' = 'full', 'third player told room is full');
select pg_temp.check(public.join_room('ZZZZ')->>'status' = 'not_found', 'unknown code not found');
select pg_temp.check(not public.can_use_room_channel('room:TEST'), 'outsider cannot use room channel');

-- host: writes snapshot (expiry pushed out), cannot change seats, can use channel
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((public.join_room('TEST')->>'seat')::int = 0, 'host re-join gets seat 0');
update public.rooms set state = '{"phase":"board"}', version = 2 where code = 'TEST';
select pg_temp.check((select version from public.rooms where code = 'TEST') = 2, 'host updates snapshot');
select pg_temp.check((select expires_at > now() + interval '23 hours' from public.rooms where code = 'TEST'), 'activity extends expiry');
do $$ begin
  update public.rooms set guest_id = '00000000-0000-0000-0000-0000000000c3' where code = 'TEST';
  raise exception 'FAILED: host could change seats';
exception when raise_exception then
  if sqlerrm like 'FAILED%' then raise; end if;
end $$;
select pg_temp.check(public.can_use_room_channel('room:TEST'), 'host can use room channel');
select pg_temp.check(not public.can_use_room_channel('room:ZZZZ'), 'host cannot use another room channel');

-- expiry
reset role;
set local session_replication_role = replica; -- skip the touch trigger to simulate 25h of inactivity
update public.rooms set expires_at = now() - interval '1 hour' where code = 'TEST';
set local session_replication_role = origin;
set local role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.check(public.join_room('TEST')->>'status' = 'expired', 'expired room reported as expired');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d4');
select pg_temp.check(public.create_room('TEST', '{}'), 'expired code can be reused');

-- cleanup job (service role) can delete expired rooms
reset role;
set local role service_role;
with d as (delete from public.rooms where expires_at < now() + interval '2 days' returning 1)
select pg_temp.check((select count(*) from d) >= 1, 'service role deletes expired rooms');
reset role;

select 'rooms checks passed' as result;
rollback;
