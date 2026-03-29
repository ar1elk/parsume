import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthenticatedRequest } from './auth.types';

const JWT_REQUIRED = 'This action requires session authentication';

@Injectable()
export class JwtOnlyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (request.authMethod !== 'jwt') {
      throw new ForbiddenException(JWT_REQUIRED);
    }

    return true;
  }
}
