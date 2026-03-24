import {
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SUPABASE_CLIENT_TOKEN, SUPABASE_NOT_FOUND_CODE } from 'src/consts';
import {
  API_KEY_GENERATION_FAILED,
  API_KEY_LIMIT_REACHED,
  API_KEY_LIST_FAILED,
  API_KEY_NOT_FOUND,
  API_KEY_REVOKE_FAILED,
  API_KEY_VALIDATION_FAILED,
  MAX_API_KEYS_PER_USER,
} from './api-keys.constants';
import { ApiKeysService } from './api-keys.service';

const MOCK_USER_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
const MOCK_KEY_ID = '550e8400-e29b-41d4-a716-446655440000';
const MOCK_KEY_NAME = 'test-key';
const MOCK_CREATED_AT = '2026-03-01T00:00:00.000Z';

const mockFrom = jest.fn();
const mockSupabase = { from: mockFrom };

describe('ApiKeysService', () => {
  let service: ApiKeysService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApiKeysService,
        { provide: SUPABASE_CLIENT_TOKEN, useValue: mockSupabase },
      ],
    }).compile();

    service = module.get<ApiKeysService>(ApiKeysService);
    mockFrom.mockReset();
  });

  // Helper to build a chainable mock for Supabase queries
  function buildChain(
    overrides: Record<string, unknown> = {},
  ): Record<string, jest.Mock> {
    const chain: Record<string, jest.Mock> = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      insert: jest.fn().mockReturnThis(),
      update: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: null, error: null }),
      ...overrides,
    };
    return chain;
  }

  // The Supabase chain for count queries: .from().select().eq().is() → resolves {count, error}
  // select() returns the chain, and is() (the terminal) resolves the promise.
  function buildCountChain(count: number | null, error: unknown = null) {
    const chain: Record<string, jest.Mock> = {};
    chain.select = jest.fn().mockReturnValue(chain);
    chain.eq = jest.fn().mockReturnValue(chain);
    chain.is = jest.fn().mockResolvedValue({ count, error });
    return chain;
  }

  describe('enforceKeyLimit (via generateKey)', () => {
    it('should throw ForbiddenException when key limit reached', async () => {
      mockFrom.mockReturnValue(
        buildCountChain(MAX_API_KEYS_PER_USER),
      );

      await expect(
        service.generateKey(MOCK_USER_ID, MOCK_KEY_NAME),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.generateKey(MOCK_USER_ID, MOCK_KEY_NAME),
      ).rejects.toThrow(API_KEY_LIMIT_REACHED);
    });

    it('should throw InternalServerErrorException on count query error', async () => {
      mockFrom.mockReturnValue(
        buildCountChain(null, { message: 'db error' }),
      );

      await expect(
        service.generateKey(MOCK_USER_ID, MOCK_KEY_NAME),
      ).rejects.toThrow(InternalServerErrorException);
      await expect(
        service.generateKey(MOCK_USER_ID, MOCK_KEY_NAME),
      ).rejects.toThrow(API_KEY_GENERATION_FAILED);
    });
  });

  describe('enforceUniqueName (via generateKey)', () => {
    it('should throw ConflictException when name already exists', async () => {
      mockFrom
        .mockReturnValueOnce(buildCountChain(0)) // enforceKeyLimit passes
        .mockReturnValueOnce(buildCountChain(1)); // enforceUniqueName finds dup

      await expect(
        service.generateKey(MOCK_USER_ID, MOCK_KEY_NAME),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('generateKey', () => {
    function mockSuccessfulGeneration() {
      const insertChain: Record<string, jest.Mock> = {};
      insertChain.insert = jest.fn().mockReturnValue(insertChain);
      insertChain.select = jest.fn().mockReturnValue(insertChain);
      insertChain.single = jest.fn().mockResolvedValue({
        data: { id: MOCK_KEY_ID, created_at: MOCK_CREATED_AT },
        error: null,
      });

      mockFrom
        .mockReturnValueOnce(buildCountChain(0)) // enforceKeyLimit
        .mockReturnValueOnce(buildCountChain(0)) // enforceUniqueName
        .mockReturnValueOnce(insertChain); // insert
    }

    it('should return key data on success', async () => {
      mockSuccessfulGeneration();

      const result = await service.generateKey(MOCK_USER_ID, MOCK_KEY_NAME);

      expect(result.id).toBe(MOCK_KEY_ID);
      expect(result.name).toBe(MOCK_KEY_NAME);
      expect(result.key).toMatch(/^cr_live_/);
      expect(result.prefix).toHaveLength(12);
      expect(result.createdAt).toBe(MOCK_CREATED_AT);
    });
  });

  describe('validateKey', () => {
    it('should return user data for valid key', async () => {
      const chain = buildChain({
        single: jest.fn().mockResolvedValue({
          data: { id: MOCK_KEY_ID, user_id: MOCK_USER_ID },
          error: null,
        }),
      });
      chain.eq = jest.fn().mockReturnValue(chain);
      chain.is = jest.fn().mockReturnValue(chain);
      chain.select = jest.fn().mockReturnValue(chain);

      // Mock the fire-and-forget update
      const updateChain = buildChain();
      updateChain.update = jest.fn().mockReturnValue(updateChain);
      updateChain.eq = jest.fn().mockResolvedValue({ error: null });

      mockFrom.mockReturnValueOnce(chain).mockReturnValueOnce(updateChain);

      const result = await service.validateKey('cr_live_abc123');

      expect(result).toEqual({ id: MOCK_USER_ID });
    });

    it('should return null for non-existent key', async () => {
      const chain = buildChain({
        single: jest.fn().mockResolvedValue({
          data: null,
          error: { code: SUPABASE_NOT_FOUND_CODE },
        }),
      });
      chain.eq = jest.fn().mockReturnValue(chain);
      chain.is = jest.fn().mockReturnValue(chain);
      chain.select = jest.fn().mockReturnValue(chain);

      mockFrom.mockReturnValue(chain);

      const result = await service.validateKey('cr_live_invalid');

      expect(result).toBeNull();
    });

    it('should throw on real DB error', async () => {
      const chain = buildChain({
        single: jest.fn().mockResolvedValue({
          data: null,
          error: { code: 'PGRST301', message: 'connection error' },
        }),
      });
      chain.eq = jest.fn().mockReturnValue(chain);
      chain.is = jest.fn().mockReturnValue(chain);
      chain.select = jest.fn().mockReturnValue(chain);

      mockFrom.mockReturnValue(chain);

      await expect(service.validateKey('cr_live_abc')).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.validateKey('cr_live_abc')).rejects.toThrow(
        API_KEY_VALIDATION_FAILED,
      );
    });
  });

  describe('listKeys', () => {
    it('should return mapped key list', async () => {
      const rows = [
        {
          id: MOCK_KEY_ID,
          key_prefix: 'cr_live_1234',
          name: 'key-1',
          created_at: MOCK_CREATED_AT,
          last_used_at: null,
          revoked_at: null,
        },
      ];
      const chain = buildChain();
      chain.eq = jest.fn().mockReturnValue(chain);
      chain.order = jest.fn().mockResolvedValue({ data: rows, error: null });
      chain.select = jest.fn().mockReturnValue(chain);

      mockFrom.mockReturnValue(chain);

      const result = await service.listKeys(MOCK_USER_ID);

      expect(result).toEqual([
        {
          id: MOCK_KEY_ID,
          prefix: 'cr_live_1234',
          name: 'key-1',
          createdAt: MOCK_CREATED_AT,
          lastUsedAt: null,
          revoked: false,
        },
      ]);
    });

    it('should throw on DB error', async () => {
      const chain = buildChain();
      chain.eq = jest.fn().mockReturnValue(chain);
      chain.order = jest.fn().mockResolvedValue({
        data: null,
        error: { message: 'db error' },
      });
      chain.select = jest.fn().mockReturnValue(chain);

      mockFrom.mockReturnValue(chain);

      await expect(service.listKeys(MOCK_USER_ID)).rejects.toThrow(
        API_KEY_LIST_FAILED,
      );
    });
  });

  describe('revokeKey', () => {
    it('should succeed for valid key', async () => {
      const chain = buildChain({
        single: jest.fn().mockResolvedValue({
          data: { id: MOCK_KEY_ID },
          error: null,
        }),
      });
      chain.update = jest.fn().mockReturnValue(chain);
      chain.eq = jest.fn().mockReturnValue(chain);
      chain.is = jest.fn().mockReturnValue(chain);
      chain.select = jest.fn().mockReturnValue(chain);

      mockFrom.mockReturnValue(chain);

      await expect(
        service.revokeKey(MOCK_USER_ID, MOCK_KEY_ID),
      ).resolves.toBeUndefined();
    });

    it('should throw NotFoundException when key not found', async () => {
      const chain = buildChain({
        single: jest.fn().mockResolvedValue({
          data: null,
          error: { code: SUPABASE_NOT_FOUND_CODE },
        }),
      });
      chain.update = jest.fn().mockReturnValue(chain);
      chain.eq = jest.fn().mockReturnValue(chain);
      chain.is = jest.fn().mockReturnValue(chain);
      chain.select = jest.fn().mockReturnValue(chain);

      mockFrom.mockReturnValue(chain);

      await expect(
        service.revokeKey(MOCK_USER_ID, MOCK_KEY_ID),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.revokeKey(MOCK_USER_ID, MOCK_KEY_ID),
      ).rejects.toThrow(API_KEY_NOT_FOUND);
    });

    it('should throw InternalServerErrorException on DB error', async () => {
      const chain = buildChain({
        single: jest.fn().mockResolvedValue({
          data: null,
          error: { code: 'PGRST301', message: 'db error' },
        }),
      });
      chain.update = jest.fn().mockReturnValue(chain);
      chain.eq = jest.fn().mockReturnValue(chain);
      chain.is = jest.fn().mockReturnValue(chain);
      chain.select = jest.fn().mockReturnValue(chain);

      mockFrom.mockReturnValue(chain);

      await expect(
        service.revokeKey(MOCK_USER_ID, MOCK_KEY_ID),
      ).rejects.toThrow(InternalServerErrorException);
      await expect(
        service.revokeKey(MOCK_USER_ID, MOCK_KEY_ID),
      ).rejects.toThrow(API_KEY_REVOKE_FAILED);
    });
  });
});
