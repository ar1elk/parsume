-- API Keys table for user-generated API key authentication
CREATE TABLE public.api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  key_hash text NOT NULL,
  key_prefix text NOT NULL,
  name text NOT NULL DEFAULT 'Default',
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  CONSTRAINT api_keys_key_hash_unique UNIQUE (key_hash)
);

-- Index for looking up keys by user
CREATE INDEX idx_api_keys_user_id ON public.api_keys(user_id);

-- Partial index for fast key validation (only active keys)
CREATE INDEX idx_api_keys_key_hash_active ON public.api_keys(key_hash) WHERE revoked_at IS NULL;

-- Enable RLS
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

-- Users can view their own API keys
CREATE POLICY "Users can view own API keys"
  ON public.api_keys FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can insert their own API keys
CREATE POLICY "Users can create own API keys"
  ON public.api_keys FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can update (revoke) their own API keys
CREATE POLICY "Users can update own API keys"
  ON public.api_keys FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Service role can do everything (for backend API key validation)
CREATE POLICY "Service role full access on api_keys"
  ON public.api_keys FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
