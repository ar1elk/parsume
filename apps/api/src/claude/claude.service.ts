import Anthropic from '@anthropic-ai/sdk';
import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { AIService } from 'src/ai/ai.service';
import { AnthropicModel } from 'src/anthropic-models';
import {
  ANTHROPIC_CLIENT_TOKEN,
  ANTHROPIC_MODEL_TOKEN,
  JSON_SYSTEM_PROMPT,
  MAX_ANTHROPIC_TOKENS,
  TEXT_CONTENT_TYPE,
  USER_ROLE,
} from 'src/consts';
import { INVALID_JSON, UNEXPECTED_AI_RESPONSE } from 'src/exceptions';

@Injectable()
export class ClaudeService extends AIService {
  constructor(
    @Inject(ANTHROPIC_CLIENT_TOKEN) private readonly client: Anthropic,
    @Inject(ANTHROPIC_MODEL_TOKEN) private readonly model: AnthropicModel,
  ) {
    super();
  }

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
