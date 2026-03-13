import { InternalServerErrorException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ANTHROPIC_CLIENT_TOKEN, ANTHROPIC_MODEL_TOKEN } from 'src/consts';
import { UNEXPECTED_AI_RESPONSE } from 'src/exceptions';
import { ClaudeService } from './claude.service';

const mockCreate = jest.fn();
const mockClient = { messages: { create: mockCreate } };

describe('ClaudeService', () => {
  let service: ClaudeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClaudeService,
        { provide: ANTHROPIC_CLIENT_TOKEN, useValue: mockClient },
        {
          provide: ANTHROPIC_MODEL_TOKEN,
          useValue: 'claude-haiku-4-5-20251001',
        },
      ],
    }).compile();

    service = module.get<ClaudeService>(ClaudeService);
    mockCreate.mockReset();
  });

  describe('completeJSON', () => {
    it('should parse valid JSON response', async () => {
      const expected = { name: 'John', age: 30 };
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: JSON.stringify(expected) }],
      });

      const result = await service.completeJSON(
        'system prompt',
        'user message',
      );
      expect(result).toEqual(expected);
    });

    it('should strip markdown code fences from JSON', async () => {
      const expected = { status: 'ok' };
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: '```json\n{"status":"ok"}\n```' }],
      });

      const result = await service.completeJSON('system', 'user');
      expect(result).toEqual(expected);
    });

    it('should throw InternalServerErrorException on non-text content', async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: 'image', source: {} }],
      });

      await expect(service.completeJSON('system', 'user')).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.completeJSON('system', 'user')).rejects.toThrow(
        UNEXPECTED_AI_RESPONSE,
      );
    });

    it('should throw InternalServerErrorException on invalid JSON', async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: 'not valid json' }],
      });

      await expect(service.completeJSON('system', 'user')).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('should pass system prompt and user message to Anthropic', async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: '{}' }],
      });

      await service.completeJSON('my system prompt', 'my user message');

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          system: expect.stringContaining('my system prompt') as string,
          messages: [{ role: 'user', content: 'my user message' }],
        }) as unknown,
      );
    });
  });
});
