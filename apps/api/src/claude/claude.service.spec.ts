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

const TEST_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    score: { type: 'number' },
  },
  required: ['name', 'score'],
};

describe('ClaudeService', () => {
  let service: ClaudeService;

  beforeEach(() => {
    service = new ClaudeService(mockClient, TEST_MODEL);
    mockCreate.mockReset();
  });

  describe('completeJSON — prompt path (no schema)', () => {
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

    it('should throw UNEXPECTED_AI_RESPONSE when content type is not text', async () => {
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

    it('should throw INVALID_JSON when response is not parseable', async () => {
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

    it('should append JSON_SYSTEM_PROMPT to the system prompt', async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: '{}' }],
      });

      await service.completeJSON('my system prompt', 'my user message');

      const callArg = (mockCreate.mock.calls[0] as [{ system: string }])[0];
      expect(callArg.system).toContain('my system prompt');
      expect(callArg.system).toContain(JSON_SYSTEM_PROMPT);
    });

    it('should pass model, max_tokens, and user message', async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: '{}' }],
      });

      await service.completeJSON('system', 'my user message');

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          model: TEST_MODEL,
          max_tokens: MAX_ANTHROPIC_TOKENS,
          messages: [{ role: USER_ROLE, content: 'my user message' }],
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

  describe('completeJSON — tool_use path (with schema)', () => {
    it('should return tool input as the parsed result', async () => {
      const expected = { name: 'Jane', score: 85 };
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'tool_use',
            id: 'tool_abc',
            name: 'structured_output',
            input: expected,
          },
        ],
      });

      const result = await service.completeJSON('system', 'user', TEST_SCHEMA);

      expect(result).toEqual(expected);
    });

    it('should pass schema as input_schema in tools config', async () => {
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'tool_use',
            id: 'tool_abc',
            name: 'structured_output',
            input: { name: 'test', score: 1 },
          },
        ],
      });

      await service.completeJSON('system', 'user', TEST_SCHEMA);

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          tools: [
            expect.objectContaining({
              name: 'structured_output',
              input_schema: TEST_SCHEMA,
            }),
          ],
        }),
      );
    });

    it('should force tool_choice to the structured_output tool', async () => {
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'tool_use',
            id: 'tool_abc',
            name: 'structured_output',
            input: { name: 'test', score: 1 },
          },
        ],
      });

      await service.completeJSON('system', 'user', TEST_SCHEMA);

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          tool_choice: {
            type: 'tool',
            name: 'structured_output',
          },
        }),
      );
    });

    it('should NOT append JSON_SYSTEM_PROMPT when schema is provided', async () => {
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'tool_use',
            id: 'tool_abc',
            name: 'structured_output',
            input: {},
          },
        ],
      });

      await service.completeJSON('my system prompt', 'user', TEST_SCHEMA);

      const callArg = (mockCreate.mock.calls[0] as [{ system: string }])[0];
      expect(callArg.system).toBe('my system prompt');
      expect(callArg.system).not.toContain(JSON_SYSTEM_PROMPT);
    });

    it('should throw UNEXPECTED_AI_RESPONSE when no tool_use block in response', async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: 'some text' }],
      });

      await expect(
        service.completeJSON('system', 'user', TEST_SCHEMA),
      ).rejects.toThrow(InternalServerErrorException);
      await expect(
        service.completeJSON('system', 'user', TEST_SCHEMA),
      ).rejects.toThrow(UNEXPECTED_AI_RESPONSE);
    });

    it('should throw UNEXPECTED_AI_RESPONSE when response content is empty', async () => {
      mockCreate.mockResolvedValue({ content: [] });

      await expect(
        service.completeJSON('system', 'user', TEST_SCHEMA),
      ).rejects.toThrow(UNEXPECTED_AI_RESPONSE);
    });

    it('should propagate Anthropic client errors', async () => {
      mockCreate.mockRejectedValue(new Error('Rate limited'));

      await expect(
        service.completeJSON('system', 'user', TEST_SCHEMA),
      ).rejects.toThrow('Rate limited');
    });
  });
});
