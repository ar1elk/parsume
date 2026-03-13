import { InternalServerErrorException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { GEMINI_CLIENT_TOKEN, GEMINI_MODEL_TOKEN } from 'src/consts';
import { UNEXPECTED_AI_RESPONSE } from 'src/exceptions';
import { GeminiService } from './gemini.service';

const mockGenerateContent = jest.fn();
const mockGetGenerativeModel = jest.fn().mockReturnValue({
  generateContent: mockGenerateContent,
});
const mockClient = { getGenerativeModel: mockGetGenerativeModel };

describe('GeminiService', () => {
  let service: GeminiService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GeminiService,
        { provide: GEMINI_CLIENT_TOKEN, useValue: mockClient },
        { provide: GEMINI_MODEL_TOKEN, useValue: 'gemini-2.5-flash' },
      ],
    }).compile();

    service = module.get<GeminiService>(GeminiService);
    mockGenerateContent.mockReset();
  });

  describe('completeJSON', () => {
    it('should parse valid JSON response', async () => {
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

    it('should strip markdown code fences from JSON', async () => {
      const expected = { status: 'ok' };
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '```json\n{"status":"ok"}\n```' },
      });

      const result = await service.completeJSON('system', 'user');
      expect(result).toEqual(expected);
    });

    it('should throw InternalServerErrorException on empty response', async () => {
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

    it('should throw InternalServerErrorException on invalid JSON', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => 'not valid json' },
      });

      await expect(service.completeJSON('system', 'user')).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('should pass system prompt to getGenerativeModel', async () => {
      mockGenerateContent.mockResolvedValue({
        response: { text: () => '{}' },
      });

      await service.completeJSON('my system prompt', 'my user message');

      expect(mockGetGenerativeModel).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gemini-2.5-flash',
          systemInstruction: expect.stringContaining(
            'my system prompt',
          ) as string,
        }) as unknown,
      );
      expect(mockGenerateContent).toHaveBeenCalledWith('my user message');
    });
  });
});
