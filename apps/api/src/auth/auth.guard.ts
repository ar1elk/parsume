import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from 'src/types/database.types';
import {
  BEARER_PREFIX,
  BEARER_PREFIX_LENGTH,
  SUPABASE_CLIENT_TOKEN,
} from 'src/consts';
import {
  INVALID_OR_EXPIRED_TOKEN,
  MISSING_AUTH_HEADER,
  MISSING_BEARER_TOKEN,
} from 'src/exceptions';
import { API_KEY_PREFIX } from 'src/api-keys/api-keys.constants';
import { ApiKeysService } from 'src/api-keys/api-keys.service';
import type { AuthenticatedRequest } from './auth.types';
import { IS_PUBLIC_KEY } from './public.decorator';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: SupabaseClient<Database, 'parsume'>,
    private readonly reflector: Reflector,
    private readonly apiKeysService: ApiKeysService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedException(MISSING_AUTH_HEADER);
    }

    if (!authHeader.startsWith(BEARER_PREFIX)) {
      throw new UnauthorizedException(MISSING_BEARER_TOKEN);
    }

    const token = authHeader.slice(BEARER_PREFIX_LENGTH);

    // API key auth: token starts with the API key prefix
    if (token.startsWith(API_KEY_PREFIX)) {
      const apiKeyUser = await this.apiKeysService.validateKey(token);
      if (!apiKeyUser) {
        throw new UnauthorizedException(INVALID_OR_EXPIRED_TOKEN);
      }
      request.user = apiKeyUser;
      request.authMethod = 'api_key';
      return true;
    }

    // JWT auth: validate via Supabase
    const {
      data: { user },
      error,
    } = await this.supabase.auth.getUser(token);

    if (error || !user) {
      throw new UnauthorizedException(INVALID_OR_EXPIRED_TOKEN);
    }

    request.user = { id: user.id, email: user.email };
    request.authMethod = 'jwt';
    return true;
  }
}
