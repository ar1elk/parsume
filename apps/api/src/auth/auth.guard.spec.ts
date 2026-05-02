import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  INVALID_OR_EXPIRED_TOKEN,
  MISSING_AUTH_HEADER,
  MISSING_BEARER_TOKEN,
} from 'src/exceptions';
import { ApiKeysService } from 'src/api-keys/api-keys.service';
import { AuthGuard } from './auth.guard';

function createMockContext(
  authHeader?: string,
): [ExecutionContext, Record<string, unknown>] {
  const request: Record<string, unknown> = {
    headers: { authorization: authHeader },
  };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => jest.fn(),
    getClass: () => jest.fn(),
  } as unknown as ExecutionContext;
  return [context, request];
}

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let mockGetUser: jest.Mock;
  let reflector: Reflector;
  let mockApiKeysService: jest.Mocked<Pick<ApiKeysService, 'validateKey'>>;

  beforeEach(() => {
    mockGetUser = jest.fn();
    const mockSupabase = { auth: { getUser: mockGetUser } };
    reflector = new Reflector();
    mockApiKeysService = { validateKey: jest.fn() };
    guard = new AuthGuard(
      mockSupabase as never,
      reflector,
      mockApiKeysService as unknown as ApiKeysService,
    );
  });

  it('should allow public routes', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);
    const [context] = createMockContext();
    expect(await guard.canActivate(context)).toBe(true);
  });

  it('should throw if no Authorization header', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const [context] = createMockContext(undefined);
    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException(MISSING_AUTH_HEADER),
    );
  });

  it('should throw if not Bearer scheme', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    const [context] = createMockContext('Basic abc123');
    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException(MISSING_BEARER_TOKEN),
    );
  });

  it('should throw if token is invalid', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    mockGetUser.mockResolvedValue({
      data: { user: null },
      error: { message: 'invalid' },
    });
    const [context] = createMockContext('Bearer invalid-token');
    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException(INVALID_OR_EXPIRED_TOKEN),
    );
  });

  it('should attach user to request on valid token', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'user-123', email: 'test@test.com' } },
      error: null,
    });
    const [context, request] = createMockContext('Bearer valid-token');

    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(request['user']).toEqual({ id: 'user-123', email: 'test@test.com' });
    expect(mockGetUser).toHaveBeenCalledWith('valid-token');
  });
});
