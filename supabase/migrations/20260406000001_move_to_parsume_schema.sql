-- Move all application tables, functions, and triggers from public to parsume schema.
-- This improves security by not exposing tables via Supabase's default PostgREST API
-- on the public schema. Only the parsume schema is explicitly exposed.

-- Create the new schema
create schema if not exists parsume;

-- Grant usage to authenticated and service_role
grant usage on schema parsume to authenticated, service_role, anon;
grant all on all tables in schema parsume to authenticated, service_role;
grant all on all sequences in schema parsume to authenticated, service_role;
alter default privileges in schema parsume grant all on tables to authenticated, service_role;
alter default privileges in schema parsume grant all on sequences to authenticated, service_role;

-- Move tables
alter table public.user_plans set schema parsume;
alter table public.usage_logs set schema parsume;
alter table public.api_keys set schema parsume;
alter table public.account_deletions set schema parsume;

-- Move functions
alter function public.check_and_log_usage(uuid, text) set schema parsume;
alter function public.rollback_usage(uuid, uuid) set schema parsume;
alter function public.handle_new_user() set schema parsume;

-- Update the auth trigger to point to the new schema
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function parsume.handle_new_user();

-- Update realtime publication
alter publication supabase_realtime drop table parsume.usage_logs;
alter publication supabase_realtime add table parsume.usage_logs;
