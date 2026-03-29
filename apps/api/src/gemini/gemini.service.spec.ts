import { InternalServerErrorException } from '@nestjs/common';
import type { GoogleGenerativeAI } from '@google/generative-ai';
import { JSON_SYSTEM_PROMPT } from 'src/consts';
import { INVALID_JSON, UNEXPECTED_AI_RESPONSE } from 'src/exceptions';
import { GeminiService } from './gemini.service';

const mockGenerateContent = jest.fn();
const mockGetGenerativeModel = jest.fn();
const mockClient = {
  getGenerativeModel: mockGetGenerativeModel,
} as unknown as GoogleGenerativeAI;
const TEST_MODEL = 'gemini-2.5-flash';

describe('GeminiService', () => {
  let service: GeminiService;

  beforeEach(() => {
    service = new GeminiService(mockClient, TEST_MODEL);
    mockGenerateContent.mockReset();
    mockGetGenerativeModel.mockReset();
    mockGetGenerativeModel.mockReturnValue({
      generateContent: mockGenerateContent,
    });
  });

  describe('completeJSON', () => {
    it('should parse a valid JSON response from Gemini', async () => {
      const expected = { name: 'John', age: 30 };
      mockGenerateContent.mockResolvedValue({
        response: { text: () => JSON.stringify(expected) },
      });

      const result = await service.completeJSON(
        'system prompt',
        'user message',
      );

      expect(result).toEqual(expected);
    });

    it('should pass responseMimeType application/json in generationConfig', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '{"status":"ok"}' },
      });

      await service.completeJSON('system', 'user');

      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const callArg = mockGetGenerativeModel.mock.calls[0][0] as {
        generationConfig: { responseMimeType: string };
      };
      expect(callArg.generationConfig.responseMimeType).toBe(
        'application/json',
      );
    });

    it('should pass responseSchema when provided', async () => {
      const schema = {
        type: 'object',
        properties: { name: { type: 'string' } },
      };
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '{"name":"test"}' },
      });

      await service.completeJSON('system', 'user', schema);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const callArg = mockGetGenerativeModel.mock.calls[0][0] as {
        generationConfig: { responseSchema: unknown };
      };
      expect(callArg.generationConfig.responseSchema).toEqual(schema);
    });

    it('should omit JSON_SYSTEM_PROMPT when responseSchema is provided', async () => {
      const schema = {
        type: 'object',
        properties: { name: { type: 'string' } },
      };
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '{"name":"test"}' },
      });

      await service.completeJSON('my system prompt', 'user', schema);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const callArg = mockGetGenerativeModel.mock.calls[0][0] as {
        systemInstruction: string;
      };
      expect(callArg.systemInstruction).toBe('my system prompt');
      expect(callArg.systemInstruction).not.toContain(JSON_SYSTEM_PROMPT);
    });

    it('should append JSON_SYSTEM_PROMPT when no schema is provided', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '{}' },
      });

      await service.completeJSON('my system prompt', 'my user message');

      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const callArg = mockGetGenerativeModel.mock.calls[0][0] as {
        systemInstruction: string;
      };
      expect(callArg.systemInstruction).toContain('my system prompt');
      expect(callArg.systemInstruction).toContain(JSON_SYSTEM_PROMPT);
    });

    it('should throw InternalServerErrorException with UNEXPECTED_AI_RESPONSE when response text is empty', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '' },
      });

      await expect(service.completeJSON('system', 'user')).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.completeJSON('system', 'user')).rejects.toThrow(
        UNEXPECTED_AI_RESPONSE,
      );
    });

    it('should throw InternalServerErrorException with INVALID_JSON when response is not parseable', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => 'not valid json' },
      });

      await expect(service.completeJSON('system', 'user')).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.completeJSON('system', 'user')).rejects.toThrow(
        INVALID_JSON,
      );
    });

    it('should pass the configured model name to getGenerativeModel', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '{}' },
      });

      await service.completeJSON('system', 'user');

      expect(mockGetGenerativeModel).toHaveBeenCalledWith(
        expect.objectContaining({ model: TEST_MODEL }),
      );
    });

    it('should pass the user message to generateContent', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '{}' },
      });

      await service.completeJSON('system', 'my user message');

      expect(mockGenerateContent).toHaveBeenCalledWith('my user message');
    });

    it('should propagate unexpected errors from the Gemini client', async () => {
      mockGenerateContent.mockRejectedValue(new Error('API quota exceeded'));

      await expect(service.completeJSON('system', 'user')).rejects.toThrow(
        'API quota exceeded',
      );
    });
  });
});
