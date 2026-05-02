import type { TypedSupabaseClient } from 'src/types/database.types';

/**
 * Revoke all currently-active API keys for a user. Used on hard cutoff events
 * (order.refunded, subscription.revoked) so a previously-issued key cannot
 * be used after access is removed.
 */
export async function revokeAllApiKeys(
  supabase: TypedSupabaseClient,
  userId: string,
): Promise<{ error: { message: string } | null }> {
  const { error } = await supabase
    .from('api_keys')
    .update({ revoked_at: new Date().toISOString() })
    .eq('user_id', userId)
    .is('revoked_at', null);
  return { error: error ? { message: error.message } : null };
}
