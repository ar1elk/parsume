import {
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { PLAN_LOOKUP_FAILED, REQUEST_LIMIT_REACHED } from 'src/exceptions';
import { PlanService } from './plan.service';

const MOCK_LOG_ID = '550e8400-e29b-41d4-a716-446655440000';
const MOCK_USER_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

const mockFrom = jest.fn();
const mockRpc = jest.fn();
const mockSend = jest.fn().mockResolvedValue('ok');
const mockRemoveChannel = jest.fn();
const mockSubscribe = jest
  .fn()
  .mockImplementation((cb: (status: string) => void) => {
    cb('SUBSCRIBED');
  });
const mockChannel = jest.fn().mockReturnValue({
  send: mockSend,
  subscribe: mockSubscribe,
});
const mockSupabase = {
  from: mockFrom,
  rpc: mockRpc,
  channel: mockChannel,
  removeChannel: mockRemoveChannel,
};

describe('PlanService', () => {
  let service: PlanService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlanService,
        { provide: SUPABASE_CLIENT_TOKEN, useValue: mockSupabase },
      ],
    }).compile();

    service = module.get<PlanService>(PlanService);
    mockFrom.mockReset();
    mockRpc.mockReset();
    mockSend.mockClear();
    mockChannel.mockClear();
    mockRemoveChannel.mockClear();
    mockSubscribe.mockClear();
  });

  describe('getUserPlan', () => {
    it('should return existing plan', async () => {
      const plan = {
        user_id: 'user-1',
        plan_tier: 'pro',
        requests_per_month: 500,
        total_requests: null,
      };
      const chain: Record<string, jest.Mock> = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: plan, error: null }),
      };
      mockFrom.mockReturnValue(chain);

      const result = await service.getUserPlan('user-1');
      expect(result).toEqual(plan);
    });

    it('should throw InternalServerErrorException on a non-PGRST116 DB error', async () => {
      const chain: Record<string, jest.Mock> = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: null,
          error: { code: 'PGRST301', message: 'connection timeout' },
        }),
      };
      mockFrom.mockReturnValue(chain);

      await expect(service.getUserPlan(MOCK_USER_ID)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.getUserPlan(MOCK_USER_ID)).rejects.toThrow(
        PLAN_LOOKUP_FAILED,
      );
    });

    it('should create default free plan when none exists', async () => {
      const selectChain: Record<string, jest.Mock> = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: null,
          error: { code: 'PGRST116' },
        }),
      };
      const createdPlan = {
        id: 'new-id',
        user_id: 'user-new',
        plan_tier: 'free',
        requests_per_month: 0,
        total_requests: 20,
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      };
      const insertChain: Record<string, jest.Mock> = {
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: createdPlan, error: null }),
      };

      mockFrom
        .mockReturnValueOnce(selectChain)
        .mockReturnValueOnce(insertChain);

      const result = await service.getUserPlan('user-new');
      expect(result.plan_tier).toBe('free');
      expect(result.total_requests).toBe(20);
      expect(result.requests_per_month).toBe(0);
    });

    it('should throw InternalServerErrorException when the default plan insert fails', async () => {
      const selectChain: Record<string, jest.Mock> = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: null,
          error: { code: 'PGRST116' },
        }),
      };
      const insertChain: Record<string, jest.Mock> = {
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: null,
          error: { message: 'insert failed' },
        }),
      };

      // Re-queue the two-step chain for each call so both assertion passes work
      mockFrom
        .mockReturnValueOnce(selectChain)
        .mockReturnValueOnce(insertChain)
        .mockReturnValueOnce(selectChain)
        .mockReturnValueOnce(insertChain);

      await expect(service.getUserPlan('user-new')).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.getUserPlan('user-new')).rejects.toThrow(
        PLAN_LOOKUP_FAILED,
      );
    });
  });

  describe('checkAndLogUsage', () => {
    it('should return log ID when rpc returns a uuid', async () => {
      mockRpc.mockResolvedValue({ data: MOCK_LOG_ID, error: null });

      const logId = await service.checkAndLogUsage(
        'user-1',
        'POST /resume/parse',
      );
      expect(logId).toBe(MOCK_LOG_ID);
    });

    it('should throw ForbiddenException when rpc returns null (free tier)', async () => {
      mockRpc.mockResolvedValue({ data: null, error: null });

      const plan = {
        user_id: 'user-1',
        plan_tier: 'free',
        requests_per_month: 0,
        total_requests: 20,
      };
      const chain: Record<string, jest.Mock> = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: plan, error: null }),
      };
      mockFrom.mockReturnValue(chain);

      await expect(
        service.checkAndLogUsage('user-1', 'POST /resume/parse'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException with monthly message when rpc returns null for paid tier (total_requests=null)', async () => {
      mockRpc.mockResolvedValue({ data: null, error: null });

      const paidPlan = {
        user_id: MOCK_USER_ID,
        plan_tier: 'basic',
        requests_per_month: 500,
        total_requests: null,
        overage_cost_per_request: null,
      };
      const chain: Record<string, jest.Mock> = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: paidPlan, error: null }),
      };
      mockFrom.mockReturnValue(chain);

      await expect(
        service.checkAndLogUsage(MOCK_USER_ID, 'POST /resume/parse'),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.checkAndLogUsage(MOCK_USER_ID, 'POST /resume/parse'),
      ).rejects.toThrow(REQUEST_LIMIT_REACHED);
    });

    it('should throw InternalServerErrorException on rpc error', async () => {
      mockRpc.mockResolvedValue({
        data: null,
        error: { message: 'db error' },
      });

      await expect(
        service.checkAndLogUsage('user-1', 'POST /resume/parse'),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('rollbackUsage', () => {
    it('should succeed when rpc returns no error', async () => {
      mockRpc.mockResolvedValue({ data: null, error: null });

      await expect(
        service.rollbackUsage(MOCK_LOG_ID, MOCK_USER_ID),
      ).resolves.toBeUndefined();

      expect(mockRpc).toHaveBeenCalledWith('rollback_usage', {
        p_log_id: MOCK_LOG_ID,
        p_user_id: MOCK_USER_ID,
      });

      expect(mockChannel).toHaveBeenCalledWith(
        `usage_rollback:${MOCK_USER_ID}`,
      );
      expect(mockSend).toHaveBeenCalledWith({
        type: 'broadcast',
        event: 'usage_rollback',
        payload: { logId: MOCK_LOG_ID },
      });
      expect(mockRemoveChannel).toHaveBeenCalled();
    });

    it('should throw on rpc failure', async () => {
      mockRpc.mockResolvedValue({
        data: null,
        error: { message: 'db error' },
      });

      await expect(
        service.rollbackUsage(MOCK_LOG_ID, MOCK_USER_ID),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });
});
