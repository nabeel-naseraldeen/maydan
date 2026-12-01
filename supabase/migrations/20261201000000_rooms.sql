-- ميدان: rooms for two-player online matches.
-- Each device signs in anonymously; only the two seated players may read a room
-- or use its realtime channel. The host (room creator) is the only writer of state.

create table if not exists public.rooms (
  code        text primary key check (code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$'),
  host_id     uuid not null default auth.uid(),
  guest_id    uuid,
  state       jsonb,
  version     integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '24 hours'
);

create index if not exists rooms_expires_at_idx on public.rooms (expires_at);

alter table public.rooms enable row level security;

-- Table privileges (newer Supabase projects do not grant these automatically).
-- Row-level security below still limits which rows each player can see or change;
-- rooms are created and joined only through the functions further down.
revoke all on public.rooms from anon, authenticated;
grant select, update on public.rooms to authenticated;
-- The daily cleanup workflow deletes expired rooms with the service-role key.
grant select, delete on public.rooms to service_role;

-- Seated players can read their room.
drop policy if exists "seated players read room" on public.rooms;
create policy "seated players read room" on public.rooms
  for select to authenticated
  using (auth.uid() = host_id or auth.uid() = guest_id);

-- Only the host writes snapshots, and cannot change who is seated.
drop policy if exists "host updates room" on public.rooms;
create policy "host updates room" on public.rooms
  for update to authenticated
  using (auth.uid() = host_id)
  with check (auth.uid() = host_id);

-- Every write counts as activity: push the expiry 24 hours out.
create or replace function public.rooms_touch() returns trigger
language plpgsql as $$
begin
  if new.host_id is distinct from old.host_id or new.guest_id is distinct from old.guest_id then
    if current_setting('maydan.seating', true) is distinct from 'on' then
      raise exception 'seats cannot be changed directly';
    end if;
  end if;
  new.updated_at := now();
  new.expires_at := now() + interval '24 hours';
  return new;
end $$;

drop trigger if exists rooms_touch on public.rooms;
create trigger rooms_touch before update on public.rooms
  for each row execute function public.rooms_touch();

-- Create a room with the caller as host. Returns false if the code is in use
-- by an active room (expired rooms with the same code are replaced).
create or replace function public.create_room(p_code text, p_state jsonb)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  inserted integer;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from rooms where code = p_code and expires_at < now();
  insert into rooms (code, host_id, state, version)
    values (p_code, auth.uid(), p_state, 1)
    on conflict (code) do nothing;
  get diagnostics inserted = row_count;
  return inserted = 1;
end $$;

-- Join or re-join a room. Returns {status, seat, state, version}.
-- status: ok | not_found | full | expired
create or replace function public.join_room(p_code text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r rooms%rowtype;
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  select * into r from rooms where code = upper(p_code) for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if r.expires_at < now() then
    return jsonb_build_object('status', 'expired');
  end if;
  if r.host_id = me then
    return jsonb_build_object('status', 'ok', 'seat', 0, 'state', r.state, 'version', r.version);
  end if;
  if r.guest_id is null then
    perform set_config('maydan.seating', 'on', true);
    update rooms set guest_id = me where code = r.code;
    perform set_config('maydan.seating', 'off', true);
  elsif r.guest_id <> me then
    return jsonb_build_object('status', 'full');
  end if;
  return jsonb_build_object('status', 'ok', 'seat', 1, 'state', r.state, 'version', r.version);
end $$;

revoke all on function public.create_room(text, jsonb) from public, anon;
revoke all on function public.join_room(text) from public, anon;
grant execute on function public.create_room(text, jsonb) to authenticated;
grant execute on function public.join_room(text) to authenticated;

-- Realtime: the private channel "room:<code>" is usable only by the room's seated players.
create or replace function public.can_use_room_channel(p_topic text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from rooms r
    where p_topic = 'room:' || r.code
      and (auth.uid() = r.host_id or auth.uid() = r.guest_id)
  );
$$;

revoke all on function public.can_use_room_channel(text) from public, anon;
grant execute on function public.can_use_room_channel(text) to authenticated;

drop policy if exists "seated players receive room channel" on realtime.messages;
create policy "seated players receive room channel" on realtime.messages
  for select to authenticated
  using (public.can_use_room_channel(realtime.topic()));

drop policy if exists "seated players send on room channel" on realtime.messages;
create policy "seated players send on room channel" on realtime.messages
  for insert to authenticated
  with check (public.can_use_room_channel(realtime.topic()));
