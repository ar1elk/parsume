-- Prevent duplicate API key names per user (only among active/non-revoked keys).
-- Revoked keys are excluded so a user can reuse a name after revoking.
CREATE UNIQUE INDEX idx_api_keys_unique_name_per_user
  ON public.api_keys (user_id, name)
  WHERE revoked_at IS NULL;
