import {
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { BillingService } from 'src/billing/billing.service';
import { AccountService } from './account.service';
import { ACCOUNT_DELETE_FAILED, INVALID_PASSWORD } from './account.constants';

// Mock createClient to return a throwaway client for password verification
const mockSignInWithPassword = jest.fn();
jest.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: { signInWithPassword: mockSignInWithPassword },
  }),
}));

const mockDeleteUser = jest.fn();
const mockInsert = jest.fn().mockResolvedValue({ error: null });
const mockSingle = jest.fn();
const mockEq = jest.fn().mockReturnValue({ single: mockSingle });
const mockSelect = jest.fn().mockReturnValue({ eq: mockEq });
const mockFrom = jest.fn().mockImplementation((table: string) => {
  if (table === 'account_deletions') {
    return { insert: mockInsert };
  }
  return { select: mockSelect };
});

const mockSupabase = {
  auth: {
    admin: {
      deleteUser: mockDeleteUser,
    },
  },
  from: mockFrom,
};

const mockConfigService = {
  get: (key: string) => {
    const config: Record<string, string> = {
      SUPABASE_URL: 'http://localhost:54321',
      SUPABASE_ANON_KEY: 'test-anon-key',
    };
    return config[key];
  },
};

const TEST_USER_ID = 'user-123';
const TEST_EMAIL = 'test@example.com';
const TEST_PASSWORD = 'password123';
const TEST_PLAN_TIER = 'starter_pack';

describe('AccountService', () => {
  let service: AccountService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AccountService,
        { provide: SUPABASE_CLIENT_TOKEN, useValue: mockSupabase },
        { provide: ConfigService, useValue: mockConfigService },
        {
          provide: BillingService,
          useValue: {
            cancelSubscription: jest
              .fn()
              .mockRejectedValue(new Error('No active subscription')),
          },
        },
      ],
    }).compile();

    service = module.get(AccountService);
    jest.clearAllMocks();

    // Default mocks
    mockSingle.mockResolvedValue({
      data: { plan_tier: TEST_PLAN_TIER },
      error: null,
    });
    mockInsert.mockResolvedValue({ error: null });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'account_deletions') {
        return { insert: mockInsert };
      }
      return { select: mockSelect };
    });
    mockSelect.mockReturnValue({ eq: mockEq });
    mockEq.mockReturnValue({ single: mockSingle });
  });

  it('should delete account after successful password verification', async () => {
    mockSignInWithPassword.mockResolvedValue({
      data: { user: { id: TEST_USER_ID } },
      error: null,
    });
    mockDeleteUser.mockResolvedValue({ data: {}, error: null });

    await expect(
      service.deleteAccount(TEST_USER_ID, TEST_EMAIL, TEST_PASSWORD),
    ).resolves.toBeUndefined();

    expect(mockSignInWithPassword).toHaveBeenCalledWith({
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
    });
    expect(mockInsert).toHaveBeenCalledWith({
      user_id: TEST_USER_ID,
      email: TEST_EMAIL,
      plan_tier: TEST_PLAN_TIER,
    });
    expect(mockDeleteUser).toHaveBeenCalledWith(TEST_USER_ID);
  });

  it('should throw UnauthorizedException on wrong password', async () => {
    mockSignInWithPassword.mockResolvedValue({
      data: null,
      error: { message: 'Invalid login credentials' },
    });

    await expect(
      service.deleteAccount(TEST_USER_ID, TEST_EMAIL, 'wrong-password'),
    ).rejects.toThrow(new UnauthorizedException(INVALID_PASSWORD));

    expect(mockDeleteUser).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('should throw HttpException when Supabase admin delete fails', async () => {
    mockSignInWithPassword.mockResolvedValue({
      data: { user: { id: TEST_USER_ID } },
      error: null,
    });
    mockDeleteUser.mockResolvedValue({
      data: null,
      error: { message: 'User not found' },
    });

    await expect(
      service.deleteAccount(TEST_USER_ID, TEST_EMAIL, TEST_PASSWORD),
    ).rejects.toThrow(
      new HttpException(
        ACCOUNT_DELETE_FAILED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      ),
    );
  });

  it('should throw when plan lookup fails', async () => {
    mockSignInWithPassword.mockResolvedValue({
      data: { user: { id: TEST_USER_ID } },
      error: null,
    });
    mockSingle.mockResolvedValue({
      data: null,
      error: { message: 'Not found' },
    });

    await expect(
      service.deleteAccount(TEST_USER_ID, TEST_EMAIL, TEST_PASSWORD),
    ).rejects.toThrow(
      new HttpException(
        ACCOUNT_DELETE_FAILED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      ),
    );

    expect(mockDeleteUser).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
  });
});
