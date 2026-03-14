import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: Record<string, unknown>): Promise<string> {
    const request = req as { ip?: string };
    const ip = request.ip;
    if (!ip) {
      throw new HttpException(
        'Unable to identify request source',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return Promise.resolve(ip);
  }
}
