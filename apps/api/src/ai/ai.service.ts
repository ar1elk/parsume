import type { JsonSchema } from './response-schemas';

export interface AIService {
  completeJSON<T extends object>(
    systemPrompt: string,
    userMessage: string,
    /** Must be a static, hardcoded schema constant. Never pass user input. */
    responseSchema?: JsonSchema,
  ): Promise<T>;
}
