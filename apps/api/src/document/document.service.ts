import {
  BadRequestException,
  forwardRef,
  Inject,
  Injectable,
} from '@nestjs/common';
import { extractRawText } from 'mammoth';
import { PDFParse } from 'pdf-parse';
import {
  ACCEPTED_FILE_FORMATS,
  MAX_FILE_SIZE_BYTES_TOKEN,
  MAX_RESUME_TEXT_LENGTH,
  MB_TO_BYTES_CONVERSION,
  TEXT_RESOLVER_TOKEN,
} from 'src/consts';
import {
  FAILED_TO_PARSE_DOCX,
  FAILED_TO_PARSE_PDF,
  FILE_TOO_LARGE,
  RESUME_TEXT_TOO_LONG,
  UNSUPPORTED_FILE_TYPE,
} from 'src/exceptions';
import type { TextResolver } from 'src/types';

@Injectable()
export class DocumentService {
  constructor(
    @Inject(MAX_FILE_SIZE_BYTES_TOKEN)
    private readonly maxFileSizeBytes: number,
    @Inject(forwardRef(() => TEXT_RESOLVER_TOKEN))
    private readonly textResolver: TextResolver,
  ) {}

  async extractText(file: Express.Multer.File): Promise<string> {
    if (file.size > this.maxFileSizeBytes) {
      throw new BadRequestException(
        `${FILE_TOO_LARGE}. Maximum size is: ${Math.round(this.maxFileSizeBytes / MB_TO_BYTES_CONVERSION)}MB`,
      );
    }

    const extractor = this.textResolver[file.mimetype];
    if (!extractor) {
      throw new BadRequestException(
        `${UNSUPPORTED_FILE_TYPE}: ${file.mimetype}. Accepted: ${ACCEPTED_FILE_FORMATS.join()}`,
      );
    }
    const text = await extractor(file.buffer);

    if (text.length > MAX_RESUME_TEXT_LENGTH) {
      throw new BadRequestException(
        `${RESUME_TEXT_TOO_LONG}. Maximum: ${MAX_RESUME_TEXT_LENGTH} characters`,
      );
    }

    return text;
  }

  async extractTextFromPDF(buffer: Buffer): Promise<string> {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return result.text.trim();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new BadRequestException(
        `${FAILED_TO_PARSE_PDF}, error: ${message}`,
      );
    } finally {
      await parser.destroy();
    }
  }

  async extractTextFromDOCX(buffer: Buffer): Promise<string> {
    try {
      const result = await extractRawText({ buffer });
      return result.value;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new BadRequestException(
        `${FAILED_TO_PARSE_DOCX}, error: ${message}`,
      );
    }
  }
}
