import { CallHandler, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Observable } from 'rxjs';
import { of, throwError } from 'rxjs';
import { IS_PUBLIC_KEY } from 'src/auth/public.decorator';
import { PlanService } from './plan.service';
import { UsageRollbackInterceptor } from './usage-rollback.interceptor';

const MOCK_LOG_ID = '550e8400-e29b-41d4-a716-446655440000';
const MOCK_USER_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

describe('UsageRollbackInterceptor', () => {
  let interceptor: UsageRollbackInterceptor;
  let mockPlanService: { rollbackUsage: jest.Mock };
  let reflector: Reflector;

  beforeEach(() => {
    mockPlanService = {
      rollbackUsage: jest.fn().mockResolvedValue(undefined),
    };
    reflector = new Reflector();
    interceptor = new UsageRollbackInterceptor(
      mockPlanService as unknown as PlanService,
      reflector,
    );
  });

  function createContext(
    isPublic: boolean,
    request: Record<string, unknown>,
  ): ExecutionContext {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(isPublic);
    return {
      switchToHttp: () => ({ getRequest: () => request }),
      getHandler: () => jest.fn(),
      getClass: () => jest.fn(),
    } as unknown as ExecutionContext;
  }

  function createCallHandler(observable: Observable<unknown>): CallHandler {
    return { handle: () => observable } as CallHandler;
  }

  describe('public routes', () => {
    it('should pass through without touching rollback for public routes', (done) => {
      // Arrange
      const request = { user: { id: MOCK_USER_ID }, usageLogId: MOCK_LOG_ID };
      const context = createContext(true, request);
      const next = createCallHandler(of({ data: 'result' }));

      // Act
      interceptor.intercept(context, next).subscribe({
        complete: () => {
          // Assert
          expect(mockPlanService.rollbackUsage).not.toHaveBeenCalled();
          // eslint-disable-next-line @typescript-eslint/unbound-method
          expect(reflector.getAllAndOverride).toHaveBeenCalledWith(
            IS_PUBLIC_KEY,
            expect.any(Array),
          );
          done();
        },
      });
    });

    it('should not call rollback even when a public route errors', (done) => {
      // Arrange
      const request = { user: { id: MOCK_USER_ID }, usageLogId: MOCK_LOG_ID };
      const context = createContext(true, request);
      const next = createCallHandler(throwError(() => new Error('upstream')));

      // Act
      interceptor.intercept(context, next).subscribe({
        error: () => {
          // Assert
          expect(mockPlanService.rollbackUsage).not.toHaveBeenCalled();
          done();
        },
      });
    });
  });

  describe('protected routes — success path', () => {
    it('should not call rollback when the handler succeeds', (done) => {
      // Arrange
      const request = {
        user: { id: MOCK_USER_ID },
        usageLogId: MOCK_LOG_ID,
      };
      const context = createContext(false, request);
      const next = createCallHandler(of({ data: 'ok' }));

      // Act
      interceptor.intercept(context, next).subscribe({
        complete: () => {
          // Assert
          expect(mockPlanService.rollbackUsage).not.toHaveBeenCalled();
          done();
        },
      });
    });
  });

  describe('protected routes — error path WITH usageLogId', () => {
    it('should call rollbackUsage with the log ID and user ID when the handler errors', (done) => {
      // Arrange
      const request = {
        user: { id: MOCK_USER_ID },
        usageLogId: MOCK_LOG_ID,
      };
      const context = createContext(false, request);
      const upstreamError = new Error('AI failed');
      const next = createCallHandler(throwError(() => upstreamError));

      // Act
      interceptor.intercept(context, next).subscribe({
        error: () => {
          // Give the fire-and-forget .catch() a microtask turn to settle
          void Promise.resolve().then(() => {
            expect(mockPlanService.rollbackUsage).toHaveBeenCalledTimes(1);
            expect(mockPlanService.rollbackUsage).toHaveBeenCalledWith(
              MOCK_LOG_ID,
              MOCK_USER_ID,
            );
            done();
          });
        },
      });
    });

    it('should re-throw the original error even after triggering rollback', (done) => {
      // Arrange
      const request = {
        user: { id: MOCK_USER_ID },
        usageLogId: MOCK_LOG_ID,
      };
      const context = createContext(false, request);
      const upstreamError = new Error('upstream failure');
      const next = createCallHandler(throwError(() => upstreamError));

      // Act
      interceptor.intercept(context, next).subscribe({
        error: (err: unknown) => {
          // Assert — the original error propagates through
          expect(err).toBe(upstreamError);
          done();
        },
      });
    });
  });

  describe('protected routes — error path WITHOUT usageLogId', () => {
    it('should NOT call rollbackUsage when usageLogId is absent on the request', (done) => {
      // Arrange — no usageLogId set (e.g. error occurred before PlanGuard set it)
      const request = {
        user: { id: MOCK_USER_ID },
        // usageLogId intentionally omitted
      };
      const context = createContext(false, request);
      const next = createCallHandler(throwError(() => new Error('early fail')));

      // Act
      interceptor.intercept(context, next).subscribe({
        error: () => {
          void Promise.resolve().then(() => {
            expect(mockPlanService.rollbackUsage).not.toHaveBeenCalled();
            done();
          });
        },
      });
    });

    it('should still re-throw the error when usageLogId is absent', (done) => {
      // Arrange
      const request = { user: { id: MOCK_USER_ID } };
      const context = createContext(false, request);
      const upstreamError = new Error('fail without log');
      const next = createCallHandler(throwError(() => upstreamError));

      // Act
      interceptor.intercept(context, next).subscribe({
        error: (err: unknown) => {
          expect(err).toBe(upstreamError);
          done();
        },
      });
    });
  });

  describe('protected routes — rollbackUsage failure', () => {
    it('should not propagate rollback errors to the subscriber', (done) => {
      // Arrange — rollback itself throws; the subscriber must still see only the original error
      mockPlanService.rollbackUsage.mockRejectedValue(
        new Error('DB connection lost'),
      );
      const request = {
        user: { id: MOCK_USER_ID },
        usageLogId: MOCK_LOG_ID,
      };
      const context = createContext(false, request);
      const upstreamError = new Error('handler failed');
      const next = createCallHandler(throwError(() => upstreamError));

      // Act
      interceptor.intercept(context, next).subscribe({
        error: (err: unknown) => {
          // The rollback error must NOT replace or join the original error
          expect(err).toBe(upstreamError);
          done();
        },
      });
    });
  });
});
