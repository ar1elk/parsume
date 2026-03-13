import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { AIService } from 'src/ai/ai.service';
import {
  GEMINI_CLIENT_TOKEN,
  GEMINI_MODEL_TOKEN,
  JSON_SYSTEM_PROMPT,
} from 'src/consts';
import { INVALID_JSON, UNEXPECTED_AI_RESPONSE } from 'src/exceptions';

@Injectable()
export class GeminiService extends AIService {
  constructor(
    @Inject(GEMINI_CLIENT_TOKEN) private readonly client: GoogleGenerativeAI,
    @Inject(GEMINI_MODEL_TOKEN) private readonly modelName: string,
  ) {
    super();
  }

  private async complete(
    systemPrompt: string,
    userMessage: string,
  ): Promise<string> {
    const model = this.client.getGenerativeModel({
      model: this.modelName,
      systemInstruction: systemPrompt,
    });

    const result = await model.generateContent(userMessage);
    const response = result.response;
    const text = response.text();

    if (!text) {
      throw new InternalServerErrorException(UNEXPECTED_AI_RESPONSE);
    }

    return text;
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
