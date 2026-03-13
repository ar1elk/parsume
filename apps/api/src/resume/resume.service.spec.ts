import { Test, TestingModule } from '@nestjs/testing';
import { CLAUDE_SERVICE_TOKEN, DOCUMENT_SERVICE_TOKEN } from 'src/consts';
import { ResumeService } from './resume.service';

const mockClaudeService = { completeJSON: jest.fn() };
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
        { provide: CLAUDE_SERVICE_TOKEN, useValue: mockClaudeService },
        { provide: DOCUMENT_SERVICE_TOKEN, useValue: mockDocumentService },
      ],
    }).compile();

    service = module.get<ResumeService>(ResumeService);
    mockClaudeService.completeJSON.mockReset();
    mockDocumentService.extractText.mockReset();
  });

  describe('parse', () => {
    it('should extract text and call Claude with parse prompt', async () => {
      mockDocumentService.extractText.mockResolvedValue(
        'John Doe, Software Engineer',
      );
      mockClaudeService.completeJSON.mockResolvedValue({
        personal_info: { full_name: 'John Doe' },
      });

      const result = await service.parse(mockFile);

      expect(mockDocumentService.extractText).toHaveBeenCalledWith(mockFile);
      expect(mockClaudeService.completeJSON).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining('John Doe, Software Engineer'),
      );
      expect(result).toEqual({ personal_info: { full_name: 'John Doe' } });
    });
  });

  describe('match', () => {
    it('should extract text and call Claude with match prompt and job description', async () => {
      mockDocumentService.extractText.mockResolvedValue('Resume text');
      mockClaudeService.completeJSON.mockResolvedValue({ overall_score: 85 });

      const result = await service.match(
        mockFile,
        'Senior React Developer position',
      );

      expect(mockClaudeService.completeJSON).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining('Senior React Developer position'),
      );
      expect(result).toEqual({ overall_score: 85 });
    });
  });

  describe('gaps', () => {
    it('should extract text and call Claude with gaps prompt', async () => {
      mockDocumentService.extractText.mockResolvedValue('Resume text');
      mockClaudeService.completeJSON.mockResolvedValue({ total_gap_score: 45 });

      const result = await service.gaps(mockFile, 'Job description text here');

      expect(mockClaudeService.completeJSON).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining('Job description text here'),
      );
      expect(result).toEqual({ total_gap_score: 45 });
    });
  });

  describe('score', () => {
    it('should extract text and call Claude with score prompt', async () => {
      mockDocumentService.extractText.mockResolvedValue('Resume text');
      mockClaudeService.completeJSON.mockResolvedValue({
        overall_score: 72,
        grade: 'B',
      });

      const result = await service.score(mockFile);

      expect(mockDocumentService.extractText).toHaveBeenCalledWith(mockFile);
      expect(result).toEqual({ overall_score: 72, grade: 'B' });
    });
  });
});
