-- ميدان: friends. Every device already has an anonymous account; a profile gives it
-- a short friend code and a name. Friends are added by code or from a shared room,
-- see each other online, invite each other to a room, and see their head-to-head
-- record. Nobody reads or writes these tables directly: only the functions below.

create table if not exists public.profiles (
  id          uuid primary key default auth.uid(),
  code        text not null unique check (code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'),
  name        text not null default '' check (char_length(name) <= 20),
  last_seen   timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

create table if not exists public.friends (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  friend_id   uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

create table if not exists public.invites (
  id          uuid primary key default gen_random_uuid(),
  from_id     uuid not null references public.profiles (id) on delete cascade,
  to_id       uuid not null references public.profiles (id) on delete cascade,
  room        text not null,
  game        text not null check (game in ('quiz', 'hand', 'u', 'words')),
  dismissed   boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists invites_to_idx on public.invites (to_id, created_at);
create index if not exists invites_from_idx on public.invites (from_id, created_at);

create table if not exists public.match_results (
  id          bigint generated always as identity primary key,
  room        text not null,
  game        text not null check (game in ('quiz', 'hand', 'u', 'words')),
  host_id     uuid not null,
  guest_id    uuid not null,
  winner      smallint check (winner in (0, 1)), -- seat; null is a draw
  created_at  timestamptz not null default now()
);

create index if not exists match_results_pair_idx on public.match_results (host_id, guest_id);
create index if not exists match_results_room_idx on public.match_results (room, created_at);

alter table public.profiles enable row level security;
alter table public.friends enable row level security;
alter table public.invites enable row level security;
alter table public.match_results enable row level security;
revoke all on public.profiles, public.friends, public.invites, public.match_results
  from anon, authenticated;
grant select, delete on public.profiles, public.friends, public.invites, public.match_results
  to service_role;

-- The caller's profile, created with a fresh friend code the first time.
create or replace function public.ensure_profile() returns public.profiles
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  p profiles%rowtype;
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  c text;
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  select * into p from profiles where id = me;
  if found then
    return p;
  end if;
  loop
    c := '';
    for i in 1..6 loop
      c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      insert into profiles (id, code) values (me, c) returning * into p;
      return p;
    exception when unique_violation then
      select * into p from profiles where id = me;
      if found then
        return p;
      end if;
      -- the code was taken: try another
    end;
  end loop;
end $$;

-- "I am here": keeps the name and the online dot up to date. Returns my friend code.
create or replace function public.friends_hello(p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare
  p profiles%rowtype := ensure_profile();
begin
  update profiles
    set name = left(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'), 20),
        last_seen = now()
    where id = p.id;
  return p.code;
end $$;

-- Both directions, so either side sees the other.
create or replace function public.befriend(a uuid, b uuid) returns text
language plpgsql security definer set search_path = public as $$
begin
  if a = b then
    return 'self';
  end if;
  if exists (select 1 from friends where user_id = a and friend_id = b) then
    return 'already';
  end if;
  if (select count(*) from friends where user_id = a) >= 100 then
    return 'limit';
  end if;
  insert into friends (user_id, friend_id) values (a, b), (b, a) on conflict do nothing;
  return 'ok';
end $$;
revoke all on function public.befriend(uuid, uuid) from public, anon, authenticated;

-- Add a friend by their code: ok | already | self | not_found | limit
create or replace function public.add_friend(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare
  p profiles%rowtype := ensure_profile();
  other uuid;
begin
  select id into other from profiles where code = upper(trim(p_code));
  if other is null then
    return 'not_found';
  end if;
  return befriend(p.id, other);
end $$;

-- Add the other player of a room I am seated in: ok | already | not_found | limit
create or replace function public.add_room_friend(p_room text) returns text
language plpgsql security definer set search_path = public as $$
declare
  p profiles%rowtype := ensure_profile();
  other uuid;
begin
  select case when host_id = p.id then guest_id else host_id end into other
    from rooms
    where code = upper(p_room) and (host_id = p.id or guest_id = p.id);
  if other is null or not exists (select 1 from profiles where id = other) then
    return 'not_found';
  end if;
  return befriend(p.id, other);
end $$;

create or replace function public.remove_friend(p_id uuid) returns void
language sql security definer set search_path = public as $$
  delete from friends
    where (user_id = auth.uid() and friend_id = p_id) or (user_id = p_id and friend_id = auth.uid());
$$;

-- My friends, online first, with our record: wins and losses are mine.
create or replace function public.friends_list()
returns table (id uuid, name text, code text, online boolean, wins int, losses int, draws int)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.code,
    p.last_seen > now() - interval '75 seconds' as online,
    (select count(*)::int from match_results m
      where (m.host_id = auth.uid() and m.guest_id = p.id and m.winner = 0)
         or (m.guest_id = auth.uid() and m.host_id = p.id and m.winner = 1)) as wins,
    (select count(*)::int from match_results m
      where (m.host_id = auth.uid() and m.guest_id = p.id and m.winner = 1)
         or (m.guest_id = auth.uid() and m.host_id = p.id and m.winner = 0)) as losses,
    (select count(*)::int from match_results m
      where m.winner is null
        and ((m.host_id = auth.uid() and m.guest_id = p.id)
          or (m.guest_id = auth.uid() and m.host_id = p.id))) as draws
  from friends f join profiles p on p.id = f.friend_id
  where f.user_id = auth.uid()
  order by (p.last_seen > now() - interval '75 seconds') desc, p.last_seen desc;
$$;

-- Invite a friend to the room I host and nobody has joined yet.
create or replace function public.send_invite(p_to uuid, p_room text, p_game text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  if not exists (select 1 from friends where user_id = me and friend_id = p_to) then
    return false;
  end if;
  if not exists (
    select 1 from rooms
    where code = upper(p_room) and host_id = me and guest_id is null and expires_at > now()
  ) then
    return false;
  end if;
  if p_game not in ('quiz', 'hand', 'u', 'words') then
    return false;
  end if;
  if (select count(*) from invites where from_id = me and created_at > now() - interval '1 hour') >= 30 then
    return false;
  end if;
  -- one invite per friend at a time; old invites go
  delete from invites where (from_id = me and to_id = p_to) or created_at < now() - interval '1 day';
  insert into invites (from_id, to_id, room, game) values (me, p_to, upper(p_room), p_game);
  return true;
end $$;

-- Invites waiting for me: recent, not dismissed, and the room still has a free seat.
create or replace function public.my_invites()
returns table (id uuid, from_name text, room text, game text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select i.id, p.name, i.room, i.game, i.created_at
  from invites i
  join profiles p on p.id = i.from_id
  join rooms r on r.code = i.room and r.host_id = i.from_id
  where i.to_id = auth.uid() and not i.dismissed
    and i.created_at > now() - interval '10 minutes'
    and r.guest_id is null and r.expires_at > now()
  order by i.created_at desc
  limit 5;
$$;

create or replace function public.dismiss_invite(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update invites set dismissed = true where id = p_id and to_id = auth.uid();
$$;

-- The host of a two-player room records how a match ended (seat 0 or 1, null for a draw).
-- At most one result per room a minute, so a replayed message cannot pile up results.
create or replace function public.record_match(p_room text, p_game text, p_winner smallint)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  r rooms%rowtype;
begin
  select * into r from rooms
    where code = upper(p_room) and host_id = auth.uid() and guest_id is not null;
  if not found or p_game not in ('quiz', 'hand', 'u', 'words')
     or (p_winner is not null and p_winner not in (0, 1)) then
    return false;
  end if;
  if exists (
    select 1 from match_results where room = r.code and created_at > now() - interval '1 minute'
  ) then
    return false;
  end if;
  insert into match_results (room, game, host_id, guest_id, winner)
    values (r.code, p_game, r.host_id, r.guest_id, p_winner);
  return true;
end $$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'ensure_profile()', 'friends_hello(text)', 'add_friend(text)', 'add_room_friend(text)',
    'remove_friend(uuid)', 'friends_list()', 'send_invite(uuid, text, text)', 'my_invites()',
    'dismiss_invite(uuid)', 'record_match(text, text, smallint)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
