export abstract class AIService {
  abstract completeJSON<T extends object>(
    systemPrompt: string,
    userMessage: string,
  ): Promise<T>;
}
