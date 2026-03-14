import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ResumeController } from './resume.controller';
import { ResumeService } from './resume.service';

const mockResumeService = {
  parse: jest.fn(),
  match: jest.fn(),
  gaps: jest.fn(),
  score: jest.fn(),
};

describe('ResumeController', () => {
  let controller: ResumeController;

  const mockFile = {
    size: 1024,
    mimetype: 'application/pdf',
    buffer: Buffer.from('fake pdf'),
    originalname: 'resume.pdf',
  } as Express.Multer.File;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ResumeController],
      providers: [{ provide: ResumeService, useValue: mockResumeService }],
    }).compile();

    controller = module.get<ResumeController>(ResumeController);
    mockResumeService.parse.mockReset();
    mockResumeService.match.mockReset();
    mockResumeService.gaps.mockReset();
    mockResumeService.score.mockReset();
  });

  describe('parse', () => {
    it('should delegate to ResumeService.parse and return the result', async () => {
      const expected = { personal_info: { full_name: 'Jane Doe' } };
      mockResumeService.parse.mockResolvedValue(expected);

      const result = await controller.parse(mockFile);

      expect(mockResumeService.parse).toHaveBeenCalledWith(mockFile);
      expect(result).toEqual(expected);
    });

    it('should propagate BadRequestException from ResumeService', async () => {
      mockResumeService.parse.mockRejectedValue(
        new BadRequestException('File too large'),
      );

      await expect(controller.parse(mockFile)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should propagate InternalServerErrorException from ResumeService', async () => {
      mockResumeService.parse.mockRejectedValue(
        new InternalServerErrorException('AI failed'),
      );

      await expect(controller.parse(mockFile)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('match', () => {
    it('should delegate to ResumeService.match passing file and job_description', async () => {
      const expected = { overall_score: 85, verdict: 'good_match' };
      mockResumeService.match.mockResolvedValue(expected);
      const body = { job_description: 'Senior React Developer with 5+ years' };

      const result = await controller.match(mockFile, body);

      expect(mockResumeService.match).toHaveBeenCalledWith(
        mockFile,
        body.job_description,
      );
      expect(result).toEqual(expected);
    });

    it('should propagate BadRequestException from ResumeService', async () => {
      mockResumeService.match.mockRejectedValue(
        new BadRequestException('Unsupported file type'),
      );
      const body = { job_description: 'some job' };

      await expect(controller.match(mockFile, body)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should propagate InternalServerErrorException from ResumeService', async () => {
      mockResumeService.match.mockRejectedValue(
        new InternalServerErrorException('AI failed'),
      );
      const body = { job_description: 'some job' };

      await expect(controller.match(mockFile, body)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('gaps', () => {
    it('should delegate to ResumeService.gaps passing file and job_description', async () => {
      const expected = { total_gap_score: 40, overall_readiness: '3_6_months' };
      mockResumeService.gaps.mockResolvedValue(expected);
      const body = {
        job_description: 'DevOps Engineer with Kubernetes experience',
      };

      const result = await controller.gaps(mockFile, body);

      expect(mockResumeService.gaps).toHaveBeenCalledWith(
        mockFile,
        body.job_description,
      );
      expect(result).toEqual(expected);
    });

    it('should propagate BadRequestException from ResumeService', async () => {
      mockResumeService.gaps.mockRejectedValue(
        new BadRequestException('File too large'),
      );
      const body = { job_description: 'some job' };

      await expect(controller.gaps(mockFile, body)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should propagate InternalServerErrorException from ResumeService', async () => {
      mockResumeService.gaps.mockRejectedValue(
        new InternalServerErrorException('AI failed'),
      );
      const body = { job_description: 'some job' };

      await expect(controller.gaps(mockFile, body)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('score', () => {
    it('should delegate to ResumeService.score and return the result', async () => {
      const expected = { overall_score: 78, grade: 'C' };
      mockResumeService.score.mockResolvedValue(expected);

      const result = await controller.score(mockFile);

      expect(mockResumeService.score).toHaveBeenCalledWith(mockFile);
      expect(result).toEqual(expected);
    });

    it('should propagate BadRequestException from ResumeService', async () => {
      mockResumeService.score.mockRejectedValue(
        new BadRequestException('Resume text too long'),
      );

      await expect(controller.score(mockFile)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should propagate InternalServerErrorException from ResumeService', async () => {
      mockResumeService.score.mockRejectedValue(
        new InternalServerErrorException('AI failed'),
      );

      await expect(controller.score(mockFile)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
