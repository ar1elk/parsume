import Anthropic from '@anthropic-ai/sdk';
import { InternalServerErrorException } from '@nestjs/common';
import type { AIService } from 'src/ai/ai.service';
import type { AnthropicModel } from 'src/anthropic-models';
import {
  JSON_SYSTEM_PROMPT,
  MAX_ANTHROPIC_TOKENS,
  TEXT_CONTENT_TYPE,
  USER_ROLE,
} from 'src/consts';
import { INVALID_JSON, UNEXPECTED_AI_RESPONSE } from 'src/exceptions';

export class ClaudeService implements AIService {
  constructor(
    private readonly client: Anthropic,
    private readonly model: AnthropicModel,
  ) {}

  private async complete(
    systemPrompt: string,
    userMessage: string,
  ): Promise<string> {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: MAX_ANTHROPIC_TOKENS,
      system: systemPrompt,
      messages: [{ role: USER_ROLE, content: userMessage }],
    });
    const content = response.content[0];

    if (content.type !== TEXT_CONTENT_TYPE) {
      throw new InternalServerErrorException(UNEXPECTED_AI_RESPONSE);
    }
    return content.text;
  }

  async completeJSON<T extends object>(
    systemPrompt: string,
    userMessage: string,
  ): Promise<T> {
    const jsonSystemPrompt = `${systemPrompt}
    
    ${JSON_SYSTEM_PROMPT}`;

    const raw = await this.complete(jsonSystemPrompt, userMessage);

    try {
      const cleaned = raw
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();
      return JSON.parse(cleaned) as T;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new InternalServerErrorException(
        `${INVALID_JSON}, error: ${message}`,
      );
    }
  }
}
