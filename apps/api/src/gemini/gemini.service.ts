import { GoogleGenerativeAI } from '@google/generative-ai';
import { InternalServerErrorException } from '@nestjs/common';
import type { AIService } from 'src/ai/ai.service';
import { JSON_SYSTEM_PROMPT } from 'src/consts';
import { extractJSON } from 'src/ai/extract-json';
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
  ): Promise<T> {
    const model = this.client.getGenerativeModel({
      model: this.modelName,
      systemInstruction: `${systemPrompt}\n\n${JSON_SYSTEM_PROMPT}`,
      generationConfig: {
        responseMimeType: GEMINI_JSON_MIME_TYPE,
      },
    });

    const result = await model.generateContent(userMessage);
    const raw = result.response.text();

    if (!raw) {
      throw new InternalServerErrorException(UNEXPECTED_AI_RESPONSE);
    }

    try {
      return JSON.parse(extractJSON(raw)) as T;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new InternalServerErrorException(
        `${INVALID_JSON}, error: ${message}`,
      );
    }
  }
}
