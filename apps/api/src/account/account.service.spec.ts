import { HttpException, HttpStatus } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { SUPABASE_CLIENT_TOKEN } from 'src/consts';
import { AccountService } from './account.service';
import { ACCOUNT_DELETE_FAILED } from './account.constants';

const mockDeleteUser = jest.fn();

const mockSupabase = {
  auth: {
    admin: {
      deleteUser: mockDeleteUser,
    },
  },
};

describe('AccountService', () => {
  let service: AccountService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AccountService,
        { provide: SUPABASE_CLIENT_TOKEN, useValue: mockSupabase },
      ],
    }).compile();

    service = module.get(AccountService);
    jest.clearAllMocks();
  });

  it('should delete account successfully', async () => {
    mockDeleteUser.mockResolvedValue({ data: {}, error: null });

    await expect(service.deleteAccount('user-123')).resolves.toBeUndefined();

    expect(mockDeleteUser).toHaveBeenCalledWith('user-123');
  });

  it('should throw HttpException when Supabase fails', async () => {
    mockDeleteUser.mockResolvedValue({
      data: null,
      error: { message: 'User not found' },
    });

    await expect(service.deleteAccount('user-456')).rejects.toThrow(
      new HttpException(
        ACCOUNT_DELETE_FAILED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      ),
    );
  });
});
