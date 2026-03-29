import Anthropic from '@anthropic-ai/sdk';
import { InternalServerErrorException } from '@nestjs/common';
import type { AIService } from 'src/ai/ai.service';
import type { JsonSchema } from 'src/ai/response-schemas';
import type { AnthropicModel } from 'src/anthropic-models';
import {
  JSON_SYSTEM_PROMPT,
  MAX_ANTHROPIC_TOKENS,
  USER_ROLE,
} from 'src/consts';
import { extractJSON } from 'src/ai/extract-json';
import { INVALID_JSON, UNEXPECTED_AI_RESPONSE } from 'src/exceptions';

const STRUCTURED_OUTPUT_TOOL_NAME = 'structured_output';

export class ClaudeService implements AIService {
  constructor(
    private readonly client: Anthropic,
    private readonly model: AnthropicModel,
  ) {}

  async completeJSON<T extends object>(
    systemPrompt: string,
    userMessage: string,
    responseSchema?: JsonSchema,
  ): Promise<T> {
    if (responseSchema) {
      return this.completeWithToolUse<T>(
        systemPrompt,
        userMessage,
        responseSchema,
      );
    }
    return this.completeWithPrompt<T>(systemPrompt, userMessage);
  }

  /**
   * Uses tool_use to force Claude to return structured JSON matching the schema.
   * The model is forced to call the tool via tool_choice, and the tool input
   * is guaranteed to conform to the input_schema.
   *
   * JSON_SYSTEM_PROMPT is intentionally omitted here — tool_use enforces
   * the schema structurally, making the "return only JSON" prompt redundant.
   */
  private async completeWithToolUse<T extends object>(
    systemPrompt: string,
    userMessage: string,
    responseSchema: JsonSchema,
  ): Promise<T> {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: MAX_ANTHROPIC_TOKENS,
      system: systemPrompt,
      messages: [{ role: USER_ROLE, content: userMessage }],
      tools: [
        {
          name: STRUCTURED_OUTPUT_TOOL_NAME,
          description:
            'Return the analysis result as structured JSON matching the schema.',
          input_schema:
            responseSchema as unknown as Anthropic.Tool['input_schema'],
        },
      ],
      tool_choice: {
        type: 'tool',
        name: STRUCTURED_OUTPUT_TOOL_NAME,
      },
    });

    const toolBlock = response.content.find(
      (block) => block.type === 'tool_use',
    );

    if (!toolBlock || toolBlock.type !== 'tool_use') {
      throw new InternalServerErrorException(UNEXPECTED_AI_RESPONSE);
    }

    return toolBlock.input as T;
  }

  /**
   * Fallback: prompt-based JSON extraction for calls without a schema.
   */
  private async completeWithPrompt<T extends object>(
    systemPrompt: string,
    userMessage: string,
  ): Promise<T> {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: MAX_ANTHROPIC_TOKENS,
      system: `${systemPrompt}\n\n${JSON_SYSTEM_PROMPT}`,
      messages: [{ role: USER_ROLE, content: userMessage }],
    });
    const content = response.content[0];

    if (content.type !== 'text') {
      throw new InternalServerErrorException(UNEXPECTED_AI_RESPONSE);
    }

    try {
      return JSON.parse(extractJSON(content.text)) as T;
    } catch {
      throw new InternalServerErrorException(INVALID_JSON);
    }
  }
}
