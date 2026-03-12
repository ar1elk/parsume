import { memoryStorage } from 'multer';
import { getMaxFileSizeBytes } from './helpers';

export const fileUploadConfig = {
  storage: memoryStorage(),
  limits: {
    fileSize: getMaxFileSizeBytes(),
  },
};
