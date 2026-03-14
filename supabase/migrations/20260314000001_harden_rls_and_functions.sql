-- ==========================================================================
-- Migration: Harden RLS and Functions
-- 1. Add RLS policies for the resumes storage bucket (storage.objects)
-- 2. Replace rollback_usage with a two-param version scoped to user_id
-- 3. Revoke execute on update_updated_at() from unprivileged roles
-- ==========================================================================

-- --------------------------------------------------------------------------
-- 1. Storage bucket RLS — resumes
-- The bucket uses a folder-per-user layout: <user_id>/<filename>
-- storage.foldername(name) splits the object path by '/' and returns the
-- array of segments. Index [1] is the first segment, which must equal the
-- calling user's UUID.
-- --------------------------------------------------------------------------

DROP POLICY IF EXISTS "resumes_select_own" ON storage.objects;
DROP POLICY IF EXISTS "resumes_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "resumes_delete_own" ON storage.objects;

CREATE POLICY "resumes_select_own" ON storage.objects
  FOR SELECT USING (bucket_id = 'resumes' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "resumes_insert_own" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'resumes' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "resumes_delete_own" ON storage.objects
  FOR DELETE USING (bucket_id = 'resumes' AND auth.uid()::text = (storage.foldername(name))[1]);

-- --------------------------------------------------------------------------
-- 2. Replace rollback_usage
-- Old signature: rollback_usage(p_log_id uuid)
-- New signature: rollback_usage(p_log_id uuid, p_user_id uuid)
-- The user_id scope is defense-in-depth: even if a log ID leaks, a caller
-- cannot delete a row belonging to a different user.
-- Drop the old single-param overload first to avoid ambiguous references.
-- --------------------------------------------------------------------------

DROP FUNCTION IF EXISTS public.rollback_usage(uuid);

CREATE OR REPLACE FUNCTION public.rollback_usage(p_log_id uuid, p_user_id uuid)
RETURNS void AS $$
BEGIN
  DELETE FROM public.usage_logs WHERE id = p_log_id AND user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.rollback_usage(uuid, uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.rollback_usage(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.rollback_usage(uuid, uuid) FROM authenticated;

-- --------------------------------------------------------------------------
-- 3. Revoke execute on update_updated_at() from unprivileged roles
-- This function fires via trigger as the table owner; no role other than
-- service_role (or the trigger mechanism itself) should be able to call it
-- directly.
-- --------------------------------------------------------------------------

REVOKE EXECUTE ON FUNCTION public.update_updated_at() FROM public;
REVOKE EXECUTE ON FUNCTION public.update_updated_at() FROM anon;
REVOKE EXECUTE ON FUNCTION public.update_updated_at() FROM authenticated;
