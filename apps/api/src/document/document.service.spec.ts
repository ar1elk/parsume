import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  MAX_FILE_SIZE_BYTES_TOKEN,
  PDF_MIME_TYPE,
  TEXT_RESOLVER_TOKEN,
} from 'src/consts';
import { DocumentService } from './document.service';

describe('DocumentService', () => {
  let service: DocumentService;
  const mockExtractor = jest.fn();
  const maxFileSize = 10 * 1024 * 1024; // 10MB

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentService,
        { provide: MAX_FILE_SIZE_BYTES_TOKEN, useValue: maxFileSize },
        {
          provide: TEXT_RESOLVER_TOKEN,
          useValue: { [PDF_MIME_TYPE]: mockExtractor },
        },
      ],
    }).compile();

    service = module.get<DocumentService>(DocumentService);
    mockExtractor.mockReset();
  });

  describe('extractText', () => {
    it('should extract text from a supported file', async () => {
      mockExtractor.mockResolvedValue('Resume content here');
      const file = {
        size: 1024,
        mimetype: PDF_MIME_TYPE,
        buffer: Buffer.from('fake pdf'),
      } as Express.Multer.File;

      const result = await service.extractText(file);
      expect(result).toBe('Resume content here');
      expect(mockExtractor).toHaveBeenCalledWith(file.buffer);
    });

    it('should throw BadRequestException if file is too large', async () => {
      const file = {
        size: maxFileSize + 1,
        mimetype: PDF_MIME_TYPE,
        buffer: Buffer.from(''),
      } as Express.Multer.File;

      await expect(service.extractText(file)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for unsupported file types', async () => {
      const file = {
        size: 1024,
        mimetype: 'application/zip',
        buffer: Buffer.from(''),
      } as Express.Multer.File;

      await expect(service.extractText(file)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
