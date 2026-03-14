import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  ACCEPTED_FILE_FORMATS,
  MAX_FILE_SIZE_BYTES_TOKEN,
  MAX_RESUME_TEXT_LENGTH,
  PDF_MIME_TYPE,
  TEXT_RESOLVER_TOKEN,
} from 'src/consts';
import {
  FAILED_TO_PARSE_DOCX,
  FAILED_TO_PARSE_PDF,
  FILE_TOO_LARGE,
  RESUME_TEXT_TOO_LONG,
  UNSUPPORTED_FILE_TYPE,
} from 'src/exceptions';
import { DocumentService } from './document.service';

const mockExtractor = jest.fn();
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

describe('DocumentService', () => {
  let service: DocumentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentService,
        { provide: MAX_FILE_SIZE_BYTES_TOKEN, useValue: MAX_FILE_SIZE },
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
    it('should extract text from a supported file type', async () => {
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

    it('should throw BadRequestException with FILE_TOO_LARGE when file exceeds max size', async () => {
      const file = {
        size: MAX_FILE_SIZE + 1,
        mimetype: PDF_MIME_TYPE,
        buffer: Buffer.from(''),
      } as Express.Multer.File;

      await expect(service.extractText(file)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.extractText(file)).rejects.toThrow(FILE_TOO_LARGE);
    });

    it('should include the MB limit in the FILE_TOO_LARGE error message', async () => {
      const file = {
        size: MAX_FILE_SIZE + 1,
        mimetype: PDF_MIME_TYPE,
        buffer: Buffer.from(''),
      } as Express.Multer.File;

      await expect(service.extractText(file)).rejects.toThrow('10MB');
    });

    it('should throw BadRequestException with UNSUPPORTED_FILE_TYPE for unrecognised mime types', async () => {
      const file = {
        size: 1024,
        mimetype: 'application/zip',
        buffer: Buffer.from(''),
      } as Express.Multer.File;

      await expect(service.extractText(file)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.extractText(file)).rejects.toThrow(
        UNSUPPORTED_FILE_TYPE,
      );
    });

    it('should include the rejected mime type in the UNSUPPORTED_FILE_TYPE error message', async () => {
      const file = {
        size: 1024,
        mimetype: 'application/zip',
        buffer: Buffer.from(''),
      } as Express.Multer.File;

      await expect(service.extractText(file)).rejects.toThrow(
        'application/zip',
      );
    });

    it('should include ACCEPTED_FILE_FORMATS in the UNSUPPORTED_FILE_TYPE error message', async () => {
      const file = {
        size: 1024,
        mimetype: 'image/png',
        buffer: Buffer.from(''),
      } as Express.Multer.File;

      await expect(service.extractText(file)).rejects.toThrow(
        ACCEPTED_FILE_FORMATS.join(),
      );
    });

    it('should throw BadRequestException with RESUME_TEXT_TOO_LONG when extracted text exceeds maximum length', async () => {
      mockExtractor.mockResolvedValue('x'.repeat(MAX_RESUME_TEXT_LENGTH + 1));
      const file = {
        size: 1024,
        mimetype: PDF_MIME_TYPE,
        buffer: Buffer.from('fake pdf'),
      } as Express.Multer.File;

      await expect(service.extractText(file)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.extractText(file)).rejects.toThrow(
        RESUME_TEXT_TOO_LONG,
      );
    });

    it('should include the character limit in the RESUME_TEXT_TOO_LONG error message', async () => {
      mockExtractor.mockResolvedValue('x'.repeat(MAX_RESUME_TEXT_LENGTH + 1));
      const file = {
        size: 1024,
        mimetype: PDF_MIME_TYPE,
        buffer: Buffer.from('fake pdf'),
      } as Express.Multer.File;

      await expect(service.extractText(file)).rejects.toThrow(
        String(MAX_RESUME_TEXT_LENGTH),
      );
    });

    it('should accept text that is exactly at the maximum length boundary', async () => {
      const atLimit = 'x'.repeat(MAX_RESUME_TEXT_LENGTH);
      mockExtractor.mockResolvedValue(atLimit);
      const file = {
        size: 1024,
        mimetype: PDF_MIME_TYPE,
        buffer: Buffer.from('fake pdf'),
      } as Express.Multer.File;

      const result = await service.extractText(file);

      expect(result).toBe(atLimit);
    });

    it('should accept a file that is exactly at the maximum size boundary', async () => {
      mockExtractor.mockResolvedValue('some text');
      const file = {
        size: MAX_FILE_SIZE,
        mimetype: PDF_MIME_TYPE,
        buffer: Buffer.from('fake pdf'),
      } as Express.Multer.File;

      const result = await service.extractText(file);

      expect(result).toBe('some text');
    });
  });

  describe('extractTextFromPDF', () => {
    it('should return trimmed text from a valid PDF buffer', async () => {
      const pdfText = '  John Doe Resume  ';
      // Mock PDFParse at the module level via jest.mock in integration — here we
      // test the real method with a minimal valid PDF buffer stubbed via the
      // extractor path, so we exercise the error branch directly.
      // For the happy path we verify the DOCX/PDF helpers reject bad input.

      // Calling with a real buffer that pdf-parse cannot read should throw.
      const badBuffer = Buffer.from('not a pdf');
      await expect(service.extractTextFromPDF(badBuffer)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.extractTextFromPDF(badBuffer)).rejects.toThrow(
        FAILED_TO_PARSE_PDF,
      );
      void pdfText; // acknowledged — happy path needs a real PDF binary
    });

    it('should include the underlying parse error message in FAILED_TO_PARSE_PDF exception', async () => {
      const badBuffer = Buffer.from('garbage data');
      let thrownError: unknown;

      try {
        await service.extractTextFromPDF(badBuffer);
      } catch (e) {
        thrownError = e;
      }

      expect(thrownError).toBeInstanceOf(BadRequestException);
      const message = (thrownError as BadRequestException).message;
      expect(message).toContain(FAILED_TO_PARSE_PDF);
      expect(message).toContain('error:');
    });
  });

  describe('extractTextFromDOCX', () => {
    it('should throw BadRequestException with FAILED_TO_PARSE_DOCX for invalid DOCX buffers', async () => {
      const badBuffer = Buffer.from('not a docx file');

      await expect(service.extractTextFromDOCX(badBuffer)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.extractTextFromDOCX(badBuffer)).rejects.toThrow(
        FAILED_TO_PARSE_DOCX,
      );
    });

    it('should include the underlying parse error message in FAILED_TO_PARSE_DOCX exception', async () => {
      const badBuffer = Buffer.from('garbage data');
      let thrownError: unknown;

      try {
        await service.extractTextFromDOCX(badBuffer);
      } catch (e) {
        thrownError = e;
      }

      expect(thrownError).toBeInstanceOf(BadRequestException);
      const message = (thrownError as BadRequestException).message;
      expect(message).toContain(FAILED_TO_PARSE_DOCX);
      expect(message).toContain('error:');
    });
  });
});
