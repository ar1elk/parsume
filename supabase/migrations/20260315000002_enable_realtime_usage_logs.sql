-- Enable Supabase Realtime on usage_logs for live dashboard updates.
-- RLS SELECT policy (auth.uid() = user_id) ensures per-user filtering.
ALTER PUBLICATION supabase_realtime ADD TABLE public.usage_logs;

-- Set replica identity to FULL so all columns (including user_id) are
-- included in Realtime change payloads. Required for client-side filtering.
ALTER TABLE public.usage_logs REPLICA IDENTITY FULL;
