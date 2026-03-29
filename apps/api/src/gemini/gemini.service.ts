import { GoogleGenerativeAI, type Schema } from '@google/generative-ai';
import { InternalServerErrorException } from '@nestjs/common';
import type { AIService } from 'src/ai/ai.service';
import type { JsonSchema } from 'src/ai/response-schemas';
import { INVALID_JSON, UNEXPECTED_AI_RESPONSE } from 'src/exceptions';

const GEMINI_JSON_MIME_TYPE = 'application/json';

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

    const result = await model.generateContent(userMessage);
    const raw = result.response.text();

    if (!raw) {
      throw new InternalServerErrorException(UNEXPECTED_AI_RESPONSE);
    }

    try {
      return JSON.parse(raw) as T;
    } catch {
      throw new InternalServerErrorException(INVALID_JSON);
    }
  }
}
