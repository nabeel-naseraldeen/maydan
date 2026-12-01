-- Minimal stand-ins for Supabase's auth/realtime schemas so the migration and
-- rooms_test.sql can run on plain PostgreSQL. Never apply this to a Supabase project.
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
create schema auth;
create function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('request.jwt.claims', true)::json->>'sub', '')::uuid $$;
create schema realtime;
create table realtime.messages (id serial primary key, topic text, payload jsonb);
create function realtime.topic() returns text language sql stable as
$$ select current_setting('realtime.topic', true) $$;
alter table realtime.messages enable row level security;
grant usage on schema auth, realtime, public to anon, authenticated;
grant select, insert on realtime.messages to authenticated;
grant usage on sequence realtime.messages_id_seq to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
