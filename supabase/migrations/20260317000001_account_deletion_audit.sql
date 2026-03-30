-- Audit log for account deletions (GDPR compliance).
-- Not linked via FK to auth.users since the user is deleted.
-- Retains minimal data needed for compliance auditing.

CREATE TABLE public.account_deletions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  email text NOT NULL,
  plan_tier text NOT NULL,
  deleted_at timestamptz NOT NULL DEFAULT now()
);

-- Only service role should read/write this table
ALTER TABLE public.account_deletions ENABLE ROW LEVEL SECURITY;

-- No RLS policies = no access via anon/authenticated roles.
-- Only the service role key (which bypasses RLS) can insert/read.

COMMENT ON TABLE public.account_deletions IS
  'GDPR audit trail for account deletions. Retained for compliance. No FK to auth.users (user is deleted).';
