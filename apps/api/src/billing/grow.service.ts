import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GROW_API_FAILED, GROW_NOT_CONFIGURED } from './billing.constants';
import type {
  GrowApproveTransactionParams,
  GrowApproveTransactionResponse,
  GrowCreatePaymentParams,
  GrowCreatePaymentResponse,
  GrowGetPaymentProcessInfoParams,
  GrowGetPaymentProcessInfoResponse,
  GrowTokenChargeParams,
  GrowTokenChargeResponse,
  GrowUpdateDirectDebitParams,
  GrowUpdateDirectDebitResponse,
} from './grow.types';

const GROW_STATUS_SUCCESS = 1;

@Injectable()
export class GrowService {
  private readonly logger = new Logger(GrowService.name);
  private readonly baseUrl: string;
  private readonly growUserId: string;
  private readonly apiKey: string;
  private readonly pageCode: string;
  private readonly pageCodeRecurring: string;

  constructor(private readonly config: ConfigService) {
    this.baseUrl =
      this.config.get<string>('GROW_BASE_URL') ??
      'https://sandbox.meshulam.co.il/api/light/server/1.0';
    this.growUserId = this.config.get<string>('GROW_USER_ID') ?? '';
    this.apiKey = this.config.get<string>('GROW_API_KEY') ?? '';
    this.pageCode = this.config.get<string>('GROW_PAGE_CODE') ?? '';
    this.pageCodeRecurring =
      this.config.get<string>('GROW_PAGE_CODE_RECURRING') ?? '';
  }

  get isConfigured(): boolean {
    return !!(this.growUserId && this.apiKey && this.pageCode);
  }

  getPageCode(): string {
    return this.pageCode;
  }

  getPageCodeRecurring(): string {
    return this.pageCodeRecurring;
  }

  getGrowUserId(): string {
    return this.growUserId;
  }

  getApiKey(): string {
    return this.apiKey;
  }

  async createPaymentProcess(
    params: GrowCreatePaymentParams,
  ): Promise<GrowCreatePaymentResponse> {
    this.ensureConfigured();
    const response = await this.post<GrowCreatePaymentResponse>(
      'createPaymentProcess',
      params,
    );

    if (response.status !== GROW_STATUS_SUCCESS || !response.data?.url) {
      this.logger.error(
        `createPaymentProcess failed: ${response.err || 'No URL returned'}`,
      );
      throw new InternalServerErrorException(GROW_API_FAILED);
    }

    return response;
  }

  async createTransactionWithToken(
    params: GrowTokenChargeParams,
  ): Promise<GrowTokenChargeResponse> {
    this.ensureConfigured();
    const response = await this.post<GrowTokenChargeResponse>(
      'createTransactionWithToken',
      params,
    );

    if (response.status !== GROW_STATUS_SUCCESS) {
      this.logger.error(
        `createTransactionWithToken failed: ${response.err || 'Unknown error'}`,
      );
      throw new InternalServerErrorException(GROW_API_FAILED);
    }

    return response;
  }

  async updateDirectDebit(
    params: GrowUpdateDirectDebitParams,
  ): Promise<GrowUpdateDirectDebitResponse> {
    this.ensureConfigured();
    const response = await this.post<GrowUpdateDirectDebitResponse>(
      'updateDirectDebit',
      params,
    );

    if (response.status !== GROW_STATUS_SUCCESS) {
      this.logger.error(
        `updateDirectDebit failed: ${response.err || 'Unknown error'}`,
      );
      throw new InternalServerErrorException(GROW_API_FAILED);
    }

    return response;
  }

  async getPaymentProcessInfo(
    params: GrowGetPaymentProcessInfoParams,
  ): Promise<GrowGetPaymentProcessInfoResponse> {
    this.ensureConfigured();
    return this.post<GrowGetPaymentProcessInfoResponse>(
      'getPaymentProcessInfo',
      params,
    );
  }

  async approveTransaction(
    params: GrowApproveTransactionParams,
  ): Promise<GrowApproveTransactionResponse> {
    this.ensureConfigured();
    return this.post<GrowApproveTransactionResponse>(
      'approveTransaction',
      params,
    );
  }

  private ensureConfigured(): void {
    if (!this.isConfigured) {
      throw new InternalServerErrorException(GROW_NOT_CONFIGURED);
    }
  }

  private async post<T>(
    endpoint: string,
    params: Record<string, string | number | undefined>,
  ): Promise<T> {
    const url = `${this.baseUrl}/${endpoint}`;
    const formData = new FormData();

    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        formData.append(key, String(value));
      }
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        this.logger.error(
          `Grow API ${endpoint} HTTP ${response.status}: ${response.statusText}`,
        );
        throw new InternalServerErrorException(GROW_API_FAILED);
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof InternalServerErrorException) {
        throw error;
      }

      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Grow API ${endpoint} network error: ${message}`);
      throw new InternalServerErrorException(GROW_API_FAILED);
    }
  }
}
