import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import {
  WALLET_TOP_UP_MAX_REQUESTS,
  WALLET_TOP_UP_MIN_REQUESTS,
} from '../billing.constants';

export class WalletTopUpDto {
  @Type(() => Number)
  @IsInt()
  @Min(WALLET_TOP_UP_MIN_REQUESTS)
  @Max(WALLET_TOP_UP_MAX_REQUESTS)
  requestCount!: number;
}
