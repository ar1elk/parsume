export interface AIService {
  completeJSON<T extends object>(
    systemPrompt: string,
    userMessage: string,
  ): Promise<T>;
}
