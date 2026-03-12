import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { extractRawText } from 'mammoth';
import { PDFParse } from 'pdf-parse';
import {
  ACCEPTED_FILE_FORMATS,
  DEFAULT_MAX_FILE_SIZE_MB,
  TEXT_RESOLVER_TOKEN,
} from 'src/consts';
import {
  FAILED_TO_PARSE_DOCX,
  FAILED_TO_PARSE_PDF,
  FILE_TOO_LARGE,
  UNSUPPORTED_FILE_TYPE,
} from 'src/exceptions';
import type { TextResolver } from 'src/types';

@Injectable()
export class DocumentService {
  constructor(
    @Inject(DEFAULT_MAX_FILE_SIZE_MB) private readonly maxFileSizeBytes: number,
    @Inject(TEXT_RESOLVER_TOKEN) private readonly textResolver: TextResolver,
  ) {}

  async extractText(file: Express.Multer.File): Promise<string> {
    if (file.size > this.maxFileSizeBytes) {
      throw new BadRequestException(
        `${FILE_TOO_LARGE}. Maximum size is: ${process.env.MAX_FILE_SIZE_MB || DEFAULT_MAX_FILE_SIZE_MB}`,
      );
    }

    const extractor = this.textResolver[file.mimetype];
    if (!extractor) {
      throw new BadRequestException(
        `${UNSUPPORTED_FILE_TYPE}: ${file.mimetype}. Accepted: ${ACCEPTED_FILE_FORMATS.join()}`,
      );
    }
    return await extractor(file.buffer);
  }

  private async extractTextFromPDF(buffer: Buffer): Promise<string> {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return result.text.trim();
    } catch (error) {
      throw new BadRequestException(
        `${FAILED_TO_PARSE_PDF}, error: ${error.message}`,
      );
    } finally {
      await parser.destroy();
    }
  }

  private async extractTextFromDOCX(buffer: Buffer): Promise<string> {
    try {
      const result = await extractRawText({ buffer });
      return result.value;
    } catch (error) {
      throw new BadRequestException(
        `${FAILED_TO_PARSE_DOCX}, error: ${error.message}`,
      );
    }
  }
}
