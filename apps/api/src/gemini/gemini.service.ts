import { GoogleGenerativeAI, type Schema } from '@google/generative-ai';
import {
  HttpException,
  HttpStatus,
  InternalServerErrorException,
} from '@nestjs/common';
import type { AIService } from 'src/ai/ai.service';
import type { JsonSchema } from 'src/ai/response-schemas';
import {
  AI_PROVIDER_RATE_LIMITED,
  AI_PROVIDER_UNAVAILABLE,
  INVALID_JSON,
  UNEXPECTED_AI_RESPONSE,
} from 'src/exceptions';
import {
  GEMINI_JSON_MIME_TYPE,
  GEMINI_RATE_LIMIT_STATUS,
  GEMINI_RESOURCE_EXHAUSTED,
} from './gemini.constants';

export class GeminiService implements AIService {
  constructor(
    private readonly client: GoogleGenerativeAI,
    private readonly modelName: string,
  ) {}

  async completeJSON<T extends object>(
    systemPrompt: string,
    userMessage: string,
    responseSchema: JsonSchema,
  ): Promise<T> {
    const model = this.client.getGenerativeModel({
      model: this.modelName,
      systemInstruction: systemPrompt,
      generationConfig: {
        responseMimeType: GEMINI_JSON_MIME_TYPE,
        responseSchema: responseSchema as unknown as Schema,
      },
    });

    let raw: string;
    try {
      const result = await model.generateContent(userMessage);
      raw = result.response.text();
    } catch (err) {
      throw this.mapProviderError(err);
    }

    if (!raw) {
      throw new InternalServerErrorException(UNEXPECTED_AI_RESPONSE);
    }

    try {
      return JSON.parse(raw) as T;
    } catch {
      throw new InternalServerErrorException(INVALID_JSON);
    }
  }

  private mapProviderError(err: unknown): HttpException {
    const message = err instanceof Error ? err.message : String(err);

    if (
      message.includes(GEMINI_RESOURCE_EXHAUSTED) ||
      message.includes(String(GEMINI_RATE_LIMIT_STATUS))
    ) {
      return new HttpException(
        AI_PROVIDER_RATE_LIMITED,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return new HttpException(
      AI_PROVIDER_UNAVAILABLE,
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
