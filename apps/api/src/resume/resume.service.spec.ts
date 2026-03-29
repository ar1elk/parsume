import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AI_SERVICE_TOKEN, DOCUMENT_SERVICE_TOKEN } from 'src/consts';
import {
  GAPS_SYSTEM_PROMPT,
  MATCH_SYSTEM_PROMPT,
  PARSE_SYSTEM_PROMPT,
  SCORE_SYSTEM_PROMPT,
} from 'src/prompts';
import {
  GAPS_RESPONSE_SCHEMA,
  MATCH_RESPONSE_SCHEMA,
  PARSE_RESPONSE_SCHEMA,
  SCORE_RESPONSE_SCHEMA,
} from 'src/ai/response-schemas';
import { ResumeService } from './resume.service';

const mockAIService = { completeJSON: jest.fn() };
const mockDocumentService = { extractText: jest.fn() };

describe('ResumeService', () => {
  let service: ResumeService;

  const mockFile = {
    size: 1024,
    mimetype: 'application/pdf',
    buffer: Buffer.from('fake'),
  } as Express.Multer.File;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResumeService,
        { provide: AI_SERVICE_TOKEN, useValue: mockAIService },
        { provide: DOCUMENT_SERVICE_TOKEN, useValue: mockDocumentService },
      ],
    }).compile();

    service = module.get<ResumeService>(ResumeService);
    mockAIService.completeJSON.mockReset();
    mockDocumentService.extractText.mockReset();
  });

  describe('parse', () => {
    it('should extract text and return the AI response', async () => {
      mockDocumentService.extractText.mockResolvedValue(
        'John Doe, Software Engineer',
      );
      mockAIService.completeJSON.mockResolvedValue({
        personal_info: { full_name: 'John Doe' },
      });

      const result = await service.parse(mockFile);

      expect(mockDocumentService.extractText).toHaveBeenCalledWith(mockFile);
      expect(result).toEqual({ personal_info: { full_name: 'John Doe' } });
    });

    it('should call AI service with PARSE_SYSTEM_PROMPT', async () => {
      mockDocumentService.extractText.mockResolvedValue('resume text');
      mockAIService.completeJSON.mockResolvedValue({});

      await service.parse(mockFile);

      expect(mockAIService.completeJSON).toHaveBeenCalledWith(
        PARSE_SYSTEM_PROMPT,
        expect.any(String),
        PARSE_RESPONSE_SCHEMA,
      );
    });

    it('should include the extracted resume text in the user message', async () => {
      mockDocumentService.extractText.mockResolvedValue(
        'John Doe, Software Engineer',
      );
      mockAIService.completeJSON.mockResolvedValue({});

      await service.parse(mockFile);

      expect(mockAIService.completeJSON).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining('John Doe, Software Engineer'),
        PARSE_RESPONSE_SCHEMA,
      );
    });

    it('should propagate BadRequestException from DocumentService', async () => {
      mockDocumentService.extractText.mockRejectedValue(
        new BadRequestException('File too large'),
      );

      await expect(service.parse(mockFile)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should propagate InternalServerErrorException from AIService', async () => {
      mockDocumentService.extractText.mockResolvedValue('resume text');
      mockAIService.completeJSON.mockRejectedValue(
        new InternalServerErrorException('AI failed'),
      );

      await expect(service.parse(mockFile)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('match', () => {
    it('should extract text and return the AI response', async () => {
      mockDocumentService.extractText.mockResolvedValue('Resume text');
      mockAIService.completeJSON.mockResolvedValue({ overall_score: 85 });

      const result = await service.match(
        mockFile,
        'Senior React Developer position',
      );

      expect(mockDocumentService.extractText).toHaveBeenCalledWith(mockFile);
      expect(result).toEqual({ overall_score: 85 });
    });

    it('should call AI service with MATCH_SYSTEM_PROMPT', async () => {
      mockDocumentService.extractText.mockResolvedValue('resume text');
      mockAIService.completeJSON.mockResolvedValue({});

      await service.match(mockFile, 'some job description');

      expect(mockAIService.completeJSON).toHaveBeenCalledWith(
        MATCH_SYSTEM_PROMPT,
        expect.any(String),
        MATCH_RESPONSE_SCHEMA,
      );
    });

    it('should include both resume text and job description in the user message', async () => {
      mockDocumentService.extractText.mockResolvedValue('My resume content');
      mockAIService.completeJSON.mockResolvedValue({});

      await service.match(mockFile, 'Senior React Developer position');

      expect(mockAIService.completeJSON).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining('My resume content'),
        MATCH_RESPONSE_SCHEMA,
      );
      expect(mockAIService.completeJSON).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining('Senior React Developer position'),
        MATCH_RESPONSE_SCHEMA,
      );
    });

    it('should propagate BadRequestException from DocumentService', async () => {
      mockDocumentService.extractText.mockRejectedValue(
        new BadRequestException('Unsupported file type'),
      );

      await expect(service.match(mockFile, 'job desc')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should propagate InternalServerErrorException from AIService', async () => {
      mockDocumentService.extractText.mockResolvedValue('resume text');
      mockAIService.completeJSON.mockRejectedValue(
        new InternalServerErrorException('AI failed'),
      );

      await expect(service.match(mockFile, 'job desc')).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('gaps', () => {
    it('should extract text and return the AI response', async () => {
      mockDocumentService.extractText.mockResolvedValue('Resume text');
      mockAIService.completeJSON.mockResolvedValue({ total_gap_score: 45 });

      const result = await service.gaps(mockFile, 'Job description text here');

      expect(mockDocumentService.extractText).toHaveBeenCalledWith(mockFile);
      expect(result).toEqual({ total_gap_score: 45 });
    });

    it('should call AI service with GAPS_SYSTEM_PROMPT', async () => {
      mockDocumentService.extractText.mockResolvedValue('resume text');
      mockAIService.completeJSON.mockResolvedValue({});

      await service.gaps(mockFile, 'some job description');

      expect(mockAIService.completeJSON).toHaveBeenCalledWith(
        GAPS_SYSTEM_PROMPT,
        expect.any(String),
        GAPS_RESPONSE_SCHEMA,
      );
    });

    it('should include both resume text and job description in the user message', async () => {
      mockDocumentService.extractText.mockResolvedValue('My resume content');
      mockAIService.completeJSON.mockResolvedValue({});

      await service.gaps(mockFile, 'Job description text here');

      expect(mockAIService.completeJSON).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining('My resume content'),
        GAPS_RESPONSE_SCHEMA,
      );
      expect(mockAIService.completeJSON).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining('Job description text here'),
        GAPS_RESPONSE_SCHEMA,
      );
    });

    it('should propagate BadRequestException from DocumentService', async () => {
      mockDocumentService.extractText.mockRejectedValue(
        new BadRequestException('File too large'),
      );

      await expect(service.gaps(mockFile, 'job desc')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should propagate InternalServerErrorException from AIService', async () => {
      mockDocumentService.extractText.mockResolvedValue('resume text');
      mockAIService.completeJSON.mockRejectedValue(
        new InternalServerErrorException('AI failed'),
      );

      await expect(service.gaps(mockFile, 'job desc')).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('score', () => {
    it('should extract text and return the AI response', async () => {
      mockDocumentService.extractText.mockResolvedValue('Resume text');
      mockAIService.completeJSON.mockResolvedValue({
        overall_score: 72,
        grade: 'B',
      });

      const result = await service.score(mockFile);

      expect(mockDocumentService.extractText).toHaveBeenCalledWith(mockFile);
      expect(result).toEqual({ overall_score: 72, grade: 'B' });
    });

    it('should call AI service with SCORE_SYSTEM_PROMPT', async () => {
      mockDocumentService.extractText.mockResolvedValue('resume text');
      mockAIService.completeJSON.mockResolvedValue({});

      await service.score(mockFile);

      expect(mockAIService.completeJSON).toHaveBeenCalledWith(
        SCORE_SYSTEM_PROMPT,
        expect.any(String),
        SCORE_RESPONSE_SCHEMA,
      );
    });

    it('should include the extracted resume text in the user message', async () => {
      mockDocumentService.extractText.mockResolvedValue('My full resume');
      mockAIService.completeJSON.mockResolvedValue({});

      await service.score(mockFile);

      expect(mockAIService.completeJSON).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining('My full resume'),
        SCORE_RESPONSE_SCHEMA,
      );
    });

    it('should propagate BadRequestException from DocumentService', async () => {
      mockDocumentService.extractText.mockRejectedValue(
        new BadRequestException('Resume text too long'),
      );

      await expect(service.score(mockFile)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should propagate InternalServerErrorException from AIService', async () => {
      mockDocumentService.extractText.mockResolvedValue('resume text');
      mockAIService.completeJSON.mockRejectedValue(
        new InternalServerErrorException('AI failed'),
      );

      await expect(service.score(mockFile)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
