import { HttpException, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ThrottlerModuleOptions } from '@nestjs/throttler';
import { CustomThrottlerGuard } from './custom-throttler.guard';

// A thin test subclass that promotes getTracker from protected to public
// so it can be called directly without double-casting internals.
class TestableCustomThrottlerGuard extends CustomThrottlerGuard {
  callGetTracker(req: Record<string, unknown>): Promise<string> {
    return this.getTracker(req);
  }
}

const UNABLE_TO_IDENTIFY_REQUEST_SOURCE = 'Unable to identify request source';

describe('CustomThrottlerGuard', () => {
  let guard: TestableCustomThrottlerGuard;

  beforeEach(() => {
    const options: ThrottlerModuleOptions = [];
    const storageService = {
      increment: jest.fn(),
    };
    const reflector = new Reflector();
    guard = new TestableCustomThrottlerGuard(
      options,
      storageService as never,
      reflector,
    );
  });

  describe('getTracker', () => {
    it('should return the request IP when IP is present', async () => {
      // Arrange
      const request: Record<string, unknown> = { ip: '192.168.1.1' };

      // Act
      const result = await guard.callGetTracker(request);

      // Assert
      expect(result).toBe('192.168.1.1');
    });

    it('should return the IP as a resolved promise (not a plain string)', async () => {
      // Arrange
      const request: Record<string, unknown> = { ip: '10.0.0.1' };

      // Act
      const result = guard.callGetTracker(request);

      // Assert — must be a Promise
      expect(result).toBeInstanceOf(Promise);
      expect(await result).toBe('10.0.0.1');
    });

    it('should throw HttpException with 429 status when IP is undefined', () => {
      // Arrange
      const request: Record<string, unknown> = { ip: undefined };

      // Act & Assert
      expect(() => guard.callGetTracker(request)).toThrow(HttpException);
    });

    it('should throw HttpException with the correct message when IP is undefined', () => {
      // Arrange
      const request: Record<string, unknown> = { ip: undefined };

      // Act & Assert
      expect(() => guard.callGetTracker(request)).toThrow(
        UNABLE_TO_IDENTIFY_REQUEST_SOURCE,
      );
    });

    it('should throw HttpException with TOO_MANY_REQUESTS status when IP is undefined', () => {
      // Arrange
      const request: Record<string, unknown> = { ip: undefined };

      // Act & Assert
      try {
        void guard.callGetTracker(request);
        fail('Expected HttpException to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(HttpException);
        expect((err as HttpException).getStatus()).toBe(
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    });

    it('should throw when the request object has no ip property at all', () => {
      // Arrange — completely empty request, no ip key
      const request: Record<string, unknown> = {};

      // Act & Assert
      expect(() => guard.callGetTracker(request)).toThrow(HttpException);
    });
  });
});
