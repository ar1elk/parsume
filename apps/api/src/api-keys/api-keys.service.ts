import { createHash, randomBytes } from 'crypto';
import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from 'src/types/database.types';
import { SUPABASE_CLIENT_TOKEN, SUPABASE_NOT_FOUND_CODE } from 'src/consts';
import {
  API_KEY_PREFIX,
  API_KEY_RANDOM_BYTES,
  API_KEY_PREFIX_DISPLAY_LENGTH,
  MAX_API_KEYS_PER_USER,
  SHA256_ALGORITHM,
  HEX_ENCODING,
  API_KEY_LIMIT_REACHED,
  API_KEY_NOT_FOUND,
  API_KEY_GENERATION_FAILED,
  API_KEY_LIST_FAILED,
  API_KEY_REVOKE_FAILED,
  API_KEY_VALIDATION_FAILED,
  API_KEY_NAME_ALREADY_EXISTS,
} from './api-keys.constants';
import type {
  GenerateKeyResponse,
  ApiKeyListItem,
  ValidatedApiKeyUser,
} from './api-keys.types';

@Injectable()
export class ApiKeysService {
  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: SupabaseClient<Database, 'parsume'>,
  ) {}

  private hashKey(rawKey: string): string {
    return createHash(SHA256_ALGORITHM).update(rawKey).digest(HEX_ENCODING);
  }

  private async enforceKeyLimit(userId: string): Promise<void> {
    const { count, error } = await this.supabase
      .from('api_keys')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('revoked_at', null);

    if (error) {
      throw new InternalServerErrorException(API_KEY_GENERATION_FAILED);
    }

    if ((count ?? 0) >= MAX_API_KEYS_PER_USER) {
      throw new ForbiddenException(API_KEY_LIMIT_REACHED);
    }
  }

  private async enforceUniqueName(userId: string, name: string): Promise<void> {
    const { count, error } = await this.supabase
      .from('api_keys')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('name', name)
      .is('revoked_at', null);

    if (error) {
      throw new InternalServerErrorException(API_KEY_GENERATION_FAILED);
    }

    if ((count ?? 0) > 0) {
      throw new ConflictException(API_KEY_NAME_ALREADY_EXISTS);
    }
  }

  async generateKey(
    userId: string,
    name: string,
  ): Promise<GenerateKeyResponse> {
    await this.enforceKeyLimit(userId);
    await this.enforceUniqueName(userId, name);

    const randomPart = randomBytes(API_KEY_RANDOM_BYTES).toString(HEX_ENCODING);
    const rawKey = `${API_KEY_PREFIX}${randomPart}`;
    const keyHash = this.hashKey(rawKey);
    const keyPrefix = rawKey.slice(0, API_KEY_PREFIX_DISPLAY_LENGTH);

    const { data, error } = await this.supabase
      .from('api_keys')
      .insert({
        user_id: userId,
        key_hash: keyHash,
        key_prefix: keyPrefix,
        name,
      })
      .select('id, created_at')
      .single();

    if (error) {
      throw new InternalServerErrorException(API_KEY_GENERATION_FAILED);
    }

    return {
      id: data.id,
      key: rawKey,
      prefix: keyPrefix,
      name,
      createdAt: data.created_at,
    };
  }

  async validateKey(rawKey: string): Promise<ValidatedApiKeyUser | null> {
    const keyHash = this.hashKey(rawKey);

    const { data, error } = await this.supabase
      .from('api_keys')
      .select('id, user_id')
      .eq('key_hash', keyHash)
      .is('revoked_at', null)
      .single();

    if (error) {
      // PGRST116 = no rows found (key doesn't exist or is revoked)
      if (error.code === SUPABASE_NOT_FOUND_CODE) {
        return null;
      }
      // Real error (network, DB down, etc.) — throw so the caller knows
      throw new InternalServerErrorException(API_KEY_VALIDATION_FAILED);
    }

    if (!data) {
      return null;
    }

    // Fire-and-forget: `void` discards the Promise without awaiting it,
    // so the response is not delayed by this background update.
    void this.supabase
      .from('api_keys')
      .update({ last_used_at: new Date().toISOString() })
      .eq('id', data.id);

    return { id: data.user_id };
  }

  async listKeys(userId: string): Promise<ApiKeyListItem[]> {
    const { data, error } = await this.supabase
      .from('api_keys')
      .select('id, key_prefix, name, created_at, last_used_at, revoked_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new InternalServerErrorException(API_KEY_LIST_FAILED);
    }

    return data.map((row) => ({
      id: row.id,
      prefix: row.key_prefix,
      name: row.name,
      createdAt: row.created_at,
      lastUsedAt: row.last_used_at,
      revoked: row.revoked_at !== null,
    }));
  }

  async revokeKey(userId: string, keyId: string): Promise<void> {
    const { data, error } = await this.supabase
      .from('api_keys')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', keyId)
      .eq('user_id', userId)
      .is('revoked_at', null)
      .select('id')
      .single();

    if (error) {
      // PGRST116 = no matching row (key not found or already revoked)
      if (error.code === SUPABASE_NOT_FOUND_CODE) {
        throw new NotFoundException(API_KEY_NOT_FOUND);
      }
      throw new InternalServerErrorException(API_KEY_REVOKE_FAILED);
    }

    if (!data) {
      throw new NotFoundException(API_KEY_NOT_FOUND);
    }
  }
}
