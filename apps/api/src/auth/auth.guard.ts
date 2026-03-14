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
import type { AuthenticatedRequest } from './auth.types';
import { IS_PUBLIC_KEY } from './public.decorator';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(SUPABASE_CLIENT_TOKEN)
    private readonly supabase: SupabaseClient<Database>,
    private readonly reflector: Reflector,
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

    const {
      data: { user },
      error,
    } = await this.supabase.auth.getUser(token);

    if (error || !user) {
      throw new UnauthorizedException(INVALID_OR_EXPIRED_TOKEN);
    }

    request.user = { id: user.id, email: user.email };
    return true;
  }
}
