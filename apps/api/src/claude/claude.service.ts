import Anthropic from '@anthropic-ai/sdk';
import {
  HttpException,
  HttpStatus,
  InternalServerErrorException,
} from '@nestjs/common';
import type { AIService } from 'src/ai/ai.service';
import type { JsonSchema } from 'src/ai/response-schemas';
import type { AnthropicModel } from 'src/anthropic-models';
import { MAX_ANTHROPIC_TOKENS, USER_ROLE } from 'src/consts';
import {
  AI_PROVIDER_RATE_LIMITED,
  AI_PROVIDER_UNAVAILABLE,
  UNEXPECTED_AI_RESPONSE,
} from 'src/exceptions';
import {
  STRUCTURED_OUTPUT_TOOL_NAME,
  STRUCTURED_OUTPUT_TOOL_DESCRIPTION,
  TOOL_USE_BLOCK_TYPE,
  TOOL_CHOICE_TYPE,
} from './claude.constants';

const ANTHROPIC_RATE_LIMIT_STATUS = 429;
const ANTHROPIC_OVERLOADED_STATUS = 529;

export class ClaudeService implements AIService {
  constructor(
    private readonly client: Anthropic,
    private readonly model: AnthropicModel,
  ) {}

  async completeJSON<T extends object>(
    systemPrompt: string,
    userMessage: string,
    responseSchema: JsonSchema,
  ): Promise<T> {
    let response: Anthropic.Message;
    try {
      response = await this.client.messages.create({
        model: this.model,
        max_tokens: MAX_ANTHROPIC_TOKENS,
        system: systemPrompt,
        messages: [{ role: USER_ROLE, content: userMessage }],
        tools: [
          {
            name: STRUCTURED_OUTPUT_TOOL_NAME,
            description: STRUCTURED_OUTPUT_TOOL_DESCRIPTION,
            input_schema:
              responseSchema as unknown as Anthropic.Tool['input_schema'],
          },
        ],
        tool_choice: {
          type: TOOL_CHOICE_TYPE,
          name: STRUCTURED_OUTPUT_TOOL_NAME,
        },
      });
    } catch (err) {
      throw this.mapProviderError(err);
    }

    const toolBlock = response.content.find(
      (block) => block.type === TOOL_USE_BLOCK_TYPE,
    );

    if (!toolBlock || toolBlock.type !== TOOL_USE_BLOCK_TYPE) {
      throw new InternalServerErrorException(UNEXPECTED_AI_RESPONSE);
    }

    return toolBlock.input as T;
  }

  private mapProviderError(err: unknown): HttpException {
    if (err instanceof Anthropic.RateLimitError) {
      return new HttpException(
        AI_PROVIDER_RATE_LIMITED,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (err instanceof Anthropic.APIError) {
      if (
        err.status === ANTHROPIC_RATE_LIMIT_STATUS ||
        err.status === ANTHROPIC_OVERLOADED_STATUS
      ) {
        return new HttpException(
          AI_PROVIDER_RATE_LIMITED,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    return new HttpException(
      AI_PROVIDER_UNAVAILABLE,
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
