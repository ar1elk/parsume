import { Polar } from '@polar-sh/sdk';
import { ConfigService } from '@nestjs/config';
import { POLAR_CLIENT_TOKEN } from '../consts';

export const polarClientProvider = {
  provide: POLAR_CLIENT_TOKEN,
  useFactory: (config: ConfigService): Polar =>
    new Polar({
      accessToken: config.get<string>('POLAR_ACCESS_TOKEN') as string,
      server: config.get<'sandbox' | 'production'>('POLAR_SERVER'),
    }),
  inject: [ConfigService],
};
