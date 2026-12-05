-- ميدان: words players accepted in «إنسان حيوان». A word the app's list did not know
-- becomes valid for everyone once hosts of three different matches accepted it.
-- Only the host of a two-player room votes, once per word; nobody reads or writes
-- the table directly.

create table if not exists public.word_votes (
  cat         text not null check (cat in ('person', 'animal', 'plant', 'thing', 'country', 'food')),
  word        text not null check (word ~ '^[ء-ي]+( [ء-ي]+)*$' and char_length(word) between 2 and 24),
  voter       uuid not null default auth.uid(),
  code        text not null,
  created_at  timestamptz not null default now(),
  primary key (cat, word, voter)
);

create index if not exists word_votes_voter_idx on public.word_votes (voter, created_at);

alter table public.word_votes enable row level security;
revoke all on public.word_votes from anon, authenticated;
grant select, delete on public.word_votes to service_role;

-- Record that the host of room p_code accepted p_word for p_cat.
-- Returns false when the vote is not counted (not that room's host, no guest yet,
-- already voted, over the daily limit, or not a valid word).
create or replace function public.learn_word(p_code text, p_cat text, p_word text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  inserted integer;
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  if not exists (
    select 1 from rooms
    where code = upper(p_code) and host_id = me and guest_id is not null and expires_at > now()
  ) then
    return false;
  end if;
  if p_cat not in ('person', 'animal', 'plant', 'thing', 'country', 'food')
     or p_word is null or char_length(p_word) not between 2 and 24
     or p_word !~ '^[ء-ي]+( [ء-ي]+)*$' then
    return false;
  end if;
  if (select count(*) from word_votes where voter = me and created_at > now() - interval '1 day') >= 100 then
    return false;
  end if;
  insert into word_votes (cat, word, voter, code)
    values (p_cat, p_word, me, upper(p_code))
    on conflict do nothing;
  get diagnostics inserted = row_count;
  return inserted = 1;
end $$;

-- The learned words: accepted by at least three different hosts.
create or replace function public.learned_words()
returns table (cat text, word text)
language sql stable security definer set search_path = public as $$
  select v.cat, v.word from word_votes v
  group by v.cat, v.word
  having count(distinct v.voter) >= 3
  limit 20000;
$$;

revoke all on function public.learn_word(text, text, text) from public, anon;
revoke all on function public.learned_words() from public;
grant execute on function public.learn_word(text, text, text) to authenticated;
grant execute on function public.learned_words() to anon, authenticated;
