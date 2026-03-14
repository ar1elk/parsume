import { InternalServerErrorException } from '@nestjs/common';
import type Anthropic from '@anthropic-ai/sdk';
import {
  JSON_SYSTEM_PROMPT,
  MAX_ANTHROPIC_TOKENS,
  USER_ROLE,
} from 'src/consts';
import type { AnthropicModel } from 'src/anthropic-models';
import { INVALID_JSON, UNEXPECTED_AI_RESPONSE } from 'src/exceptions';
import { ClaudeService } from './claude.service';

const mockCreate = jest.fn();
const mockClient = { messages: { create: mockCreate } } as unknown as Anthropic;
const TEST_MODEL = 'claude-haiku-4-5-20251001' as AnthropicModel;

describe('ClaudeService', () => {
  let service: ClaudeService;

  beforeEach(() => {
    service = new ClaudeService(mockClient, TEST_MODEL);
    mockCreate.mockReset();
  });

  describe('completeJSON', () => {
    it('should parse a valid JSON response from Anthropic', async () => {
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

    it('should strip ```json code fences and parse the underlying JSON', async () => {
      const expected = { status: 'ok' };
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: '```json\n{"status":"ok"}\n```' }],
      });

      const result = await service.completeJSON('system', 'user');

      expect(result).toEqual(expected);
    });

    it('should strip plain ``` code fences and parse the underlying JSON', async () => {
      const expected = { status: 'ok' };
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: '```\n{"status":"ok"}\n```' }],
      });

      const result = await service.completeJSON('system', 'user');

      expect(result).toEqual(expected);
    });

    it('should throw InternalServerErrorException with UNEXPECTED_AI_RESPONSE when content type is not text', async () => {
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

    it('should throw InternalServerErrorException with INVALID_JSON prefix when response is not parseable JSON', async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: 'not valid json' }],
      });

      await expect(service.completeJSON('system', 'user')).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.completeJSON('system', 'user')).rejects.toThrow(
        INVALID_JSON,
      );
    });

    it('should append JSON_SYSTEM_PROMPT to the provided system prompt', async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: '{}' }],
      });

      await service.completeJSON('my system prompt', 'my user message');

      const callArg = (mockCreate.mock.calls[0] as [{ system: string }])[0];
      expect(callArg.system).toContain('my system prompt');
      expect(callArg.system).toContain(JSON_SYSTEM_PROMPT);
    });

    it('should pass the user message with the USER_ROLE to Anthropic', async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: '{}' }],
      });

      await service.completeJSON('system', 'my user message');

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          messages: [{ role: USER_ROLE, content: 'my user message' }],
        }),
      );
    });

    it('should pass the configured model and max_tokens to Anthropic', async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: '{}' }],
      });

      await service.completeJSON('system', 'user');

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          model: TEST_MODEL,
          max_tokens: MAX_ANTHROPIC_TOKENS,
        }),
      );
    });

    it('should propagate unexpected errors from the Anthropic client', async () => {
      mockCreate.mockRejectedValue(new Error('Network failure'));

      await expect(service.completeJSON('system', 'user')).rejects.toThrow(
        'Network failure',
      );
    });
  });
});
