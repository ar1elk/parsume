import { BadRequestException, Injectable } from '@nestjs/common';
import { extractRawText } from 'mammoth';
import { PDFParse } from 'pdf-parse';
import {
  ACCEPTED_FILE_FORMATS,
  CONVERSION_BASE,
  DEFAULT_MAX_FILE_SIZE_MB,
  MB_TO_BYTES_CONVERSION,
  MSWORD_MIME_TYPE,
  PDF_MIME_TYPE,
} from 'src/consts';
import {
  FAILED_TO_PARSE_DOCX,
  FAILED_TO_PARSE_PDF,
  FILE_TOO_LARGE_EXCEPTION,
  UNSUPPORTED_FILE_TYPE_EXCEPTION,
} from 'src/exceptions';

@Injectable()
export class DocumentService {
  private readonly MAX_FILE_SIZE_BYTES =
    parseInt(
      process.env.MAX_FILE_SIZE_MB || DEFAULT_MAX_FILE_SIZE_MB,
      CONVERSION_BASE,
    ) * MB_TO_BYTES_CONVERSION;
  private readonly textResolver: Record<
    string,
    (file: Buffer) => Promise<string>
  > = {
    [PDF_MIME_TYPE]: this.extractTextFromPDF,
    [MSWORD_MIME_TYPE]: this.extractTextFromDOCX,
  };

  async extractText(file: Express.Multer.File): Promise<string> {
    if (file.size > this.MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException(
        `${FILE_TOO_LARGE_EXCEPTION}. Maximum size is: ${process.env.MAX_FILE_SIZE_MB || DEFAULT_MAX_FILE_SIZE_MB}`,
      );
    }

    const extractor = this.textResolver[file.mimetype];
    if (!extractor) {
      throw new BadRequestException(
        `${UNSUPPORTED_FILE_TYPE_EXCEPTION}: ${file.mimetype}. Accepted: ${ACCEPTED_FILE_FORMATS.join()}`,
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
