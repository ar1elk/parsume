import { HttpException, InternalServerErrorException } from '@nestjs/common';
import type { GoogleGenerativeAI } from '@google/generative-ai';
import { INVALID_JSON, UNEXPECTED_AI_RESPONSE } from 'src/exceptions';
import { GeminiService } from './gemini.service';

const mockGenerateContent = jest.fn();
const mockGetGenerativeModel = jest.fn();
const mockClient = {
  getGenerativeModel: mockGetGenerativeModel,
} as unknown as GoogleGenerativeAI;
const TEST_MODEL = 'gemini-2.5-flash';
const TEST_SCHEMA = {
  type: 'object',
  properties: { name: { type: 'string' } },
  required: ['name'],
};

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
    it('should parse a valid JSON response', async () => {
      const expected = { name: 'John' };
      mockGenerateContent.mockResolvedValue({
        response: { text: () => JSON.stringify(expected) },
      });

      const result = await service.completeJSON(
        'system prompt',
        'user message',
        TEST_SCHEMA,
      );

      expect(result).toEqual(expected);
    });

    it('should pass responseMimeType application/json in generationConfig', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '{"name":"ok"}' },
      });

      await service.completeJSON('system', 'user', TEST_SCHEMA);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const callArg = mockGetGenerativeModel.mock.calls[0][0] as {
        generationConfig: { responseMimeType: string };
      };
      expect(callArg.generationConfig.responseMimeType).toBe(
        'application/json',
      );
    });

    it('should pass responseSchema in generationConfig', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '{"name":"test"}' },
      });

      await service.completeJSON('system', 'user', TEST_SCHEMA);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const callArg = mockGetGenerativeModel.mock.calls[0][0] as {
        generationConfig: { responseSchema: unknown };
      };
      expect(callArg.generationConfig.responseSchema).toEqual(TEST_SCHEMA);
    });

    it('should pass system prompt without JSON_SYSTEM_PROMPT', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '{"name":"test"}' },
      });

      await service.completeJSON('my system prompt', 'user', TEST_SCHEMA);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const callArg = mockGetGenerativeModel.mock.calls[0][0] as {
        systemInstruction: string;
      };
      expect(callArg.systemInstruction).toBe('my system prompt');
    });

    it('should throw UNEXPECTED_AI_RESPONSE when response text is empty', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '' },
      });

      await expect(
        service.completeJSON('system', 'user', TEST_SCHEMA),
      ).rejects.toThrow(InternalServerErrorException);
      await expect(
        service.completeJSON('system', 'user', TEST_SCHEMA),
      ).rejects.toThrow(UNEXPECTED_AI_RESPONSE);
    });

    it('should throw INVALID_JSON when response is not parseable', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => 'not valid json' },
      });

      await expect(
        service.completeJSON('system', 'user', TEST_SCHEMA),
      ).rejects.toThrow(InternalServerErrorException);
      await expect(
        service.completeJSON('system', 'user', TEST_SCHEMA),
      ).rejects.toThrow(INVALID_JSON);
    });

    it('should pass the configured model name', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '{"name":"test"}' },
      });

      await service.completeJSON('system', 'user', TEST_SCHEMA);

      expect(mockGetGenerativeModel).toHaveBeenCalledWith(
        expect.objectContaining({ model: TEST_MODEL }),
      );
    });

    it('should pass the user message to generateContent', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '{"name":"test"}' },
      });

      await service.completeJSON('system', 'my user message', TEST_SCHEMA);

      expect(mockGenerateContent).toHaveBeenCalledWith('my user message');
    });

    it('should throw HttpException when Gemini client errors', async () => {
      mockGenerateContent.mockRejectedValue(new Error('API quota exceeded'));

      await expect(
        service.completeJSON('system', 'user', TEST_SCHEMA),
      ).rejects.toThrow(HttpException);
    });
  });
});
