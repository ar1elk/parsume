import {
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { PlanService } from './plan.service';

const MOCK_LOG_ID = '550e8400-e29b-41d4-a716-446655440000';

const mockFrom = jest.fn();
const mockRpc = jest.fn();
const mockSupabase = { from: mockFrom, rpc: mockRpc };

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

    it('should create default free plan when none exists', async () => {
      const selectChain: Record<string, jest.Mock> = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: null,
          error: { code: 'PGRST116' },
        }),
      };
      const insertChain: Record<string, jest.Mock> = {
        insert: jest.fn().mockResolvedValue({ error: null }),
      };

      mockFrom
        .mockReturnValueOnce(selectChain)
        .mockReturnValueOnce(insertChain);

      const result = await service.getUserPlan('user-new');
      expect(result.plan_tier).toBe('free');
      expect(result.total_requests).toBe(10);
      expect(result.requests_per_month).toBe(0);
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
        total_requests: 10,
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

      await expect(service.rollbackUsage(MOCK_LOG_ID)).resolves.toBeUndefined();

      expect(mockRpc).toHaveBeenCalledWith('rollback_usage', {
        p_log_id: MOCK_LOG_ID,
      });
    });

    it('should throw on rpc failure', async () => {
      mockRpc.mockResolvedValue({
        data: null,
        error: { message: 'db error' },
      });

      await expect(service.rollbackUsage(MOCK_LOG_ID)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
