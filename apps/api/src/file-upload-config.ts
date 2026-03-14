import { BadRequestException } from '@nestjs/common';
import type { Request } from 'express';
import { memoryStorage } from 'multer';
import {
  ACCEPTED_FILE_FORMATS,
  MSWORD_MIME_TYPE,
  NEW_WORD_MIME_TYPE,
  PDF_MIME_TYPE,
} from './consts';
import { UNSUPPORTED_FILE_TYPE } from './exceptions';
import { getMaxFileSizeBytes } from './helpers';

const ALLOWED_MIME_TYPES = [
  PDF_MIME_TYPE,
  MSWORD_MIME_TYPE,
  NEW_WORD_MIME_TYPE,
];

export const fileUploadConfig = {
  storage: memoryStorage(),
  limits: {
    fileSize: getMaxFileSizeBytes(),
  },
  fileFilter: (
    _req: Request,
    file: Express.Multer.File,
    callback: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      callback(null, true);
    } else {
      callback(
        new BadRequestException(
          `${UNSUPPORTED_FILE_TYPE}: ${file.mimetype}. Accepted: ${ACCEPTED_FILE_FORMATS.join()}`,
        ),
        false,
      );
    }
  },
};
