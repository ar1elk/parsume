import { HttpException, InternalServerErrorException } from '@nestjs/common';
import type Anthropic from '@anthropic-ai/sdk';
import { MAX_ANTHROPIC_TOKENS, USER_ROLE } from 'src/consts';
import type { AnthropicModel } from 'src/anthropic-models';
import { UNEXPECTED_AI_RESPONSE } from 'src/exceptions';
import { ClaudeService } from './claude.service';
import {
  STRUCTURED_OUTPUT_TOOL_NAME,
  TOOL_CHOICE_TYPE,
} from './claude.constants';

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

function mockToolUseResponse(input: Record<string, unknown>) {
  return {
    content: [
      {
        type: 'tool_use',
        id: 'tool_abc',
        name: STRUCTURED_OUTPUT_TOOL_NAME,
        input,
      },
    ],
  };
}

describe('ClaudeService', () => {
  let service: ClaudeService;

  beforeEach(() => {
    service = new ClaudeService(mockClient, TEST_MODEL);
    mockCreate.mockReset();
  });

  describe('completeJSON', () => {
    it('should return tool input as the parsed result', async () => {
      const expected = { name: 'Jane', score: 85 };
      mockCreate.mockResolvedValue(mockToolUseResponse(expected));

      const result = await service.completeJSON('system', 'user', TEST_SCHEMA);

      expect(result).toEqual(expected);
    });

    it('should pass schema as input_schema in tools config', async () => {
      mockCreate.mockResolvedValue(
        mockToolUseResponse({ name: 'test', score: 1 }),
      );

      await service.completeJSON('system', 'user', TEST_SCHEMA);

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          tools: [
            expect.objectContaining({
              name: STRUCTURED_OUTPUT_TOOL_NAME,
              input_schema: TEST_SCHEMA,
            }),
          ],
        }),
      );
    });

    it('should force tool_choice to the structured_output tool', async () => {
      mockCreate.mockResolvedValue(
        mockToolUseResponse({ name: 'test', score: 1 }),
      );

      await service.completeJSON('system', 'user', TEST_SCHEMA);

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          tool_choice: {
            type: TOOL_CHOICE_TYPE,
            name: STRUCTURED_OUTPUT_TOOL_NAME,
          },
        }),
      );
    });

    it('should pass system prompt directly (no JSON_SYSTEM_PROMPT)', async () => {
      mockCreate.mockResolvedValue(mockToolUseResponse({}));

      await service.completeJSON('my system prompt', 'user', TEST_SCHEMA);

      const callArg = (mockCreate.mock.calls[0] as [{ system: string }])[0];
      expect(callArg.system).toBe('my system prompt');
    });

    it('should pass model, max_tokens, and user message', async () => {
      mockCreate.mockResolvedValue(
        mockToolUseResponse({ name: 'test', score: 1 }),
      );

      await service.completeJSON('system', 'my user message', TEST_SCHEMA);

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          model: TEST_MODEL,
          max_tokens: MAX_ANTHROPIC_TOKENS,
          messages: [{ role: USER_ROLE, content: 'my user message' }],
        }),
      );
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

    it('should throw 429 when Anthropic client errors', async () => {
      mockCreate.mockRejectedValue(new Error('Connection refused'));

      await expect(
        service.completeJSON('system', 'user', TEST_SCHEMA),
      ).rejects.toThrow(HttpException);
    });
  });
});
