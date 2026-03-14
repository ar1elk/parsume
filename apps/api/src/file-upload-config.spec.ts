import { BadRequestException } from '@nestjs/common';
import {
  ACCEPTED_FILE_FORMATS,
  MSWORD_MIME_TYPE,
  NEW_WORD_MIME_TYPE,
  PDF_MIME_TYPE,
} from './consts';
import { UNSUPPORTED_FILE_TYPE } from './exceptions';
import { fileUploadConfig } from './file-upload-config';

// Extract the fileFilter so every test can call it directly.
const { fileFilter } = fileUploadConfig;

// Minimal stub for the parts of Express.Multer.File that fileFilter reads.
function makeFile(mimetype: string): Express.Multer.File {
  return {
    mimetype,
    fieldname: 'resume',
    originalname: 'test.pdf',
    encoding: '7bit',
    size: 1024,
    destination: '',
    filename: '',
    path: '',
    buffer: Buffer.alloc(0),
    stream: null as never,
  };
}

// Stub for Express.Request — fileFilter ignores the request entirely.
const stubRequest = {} as never;

describe('fileUploadConfig', () => {
  describe('fileFilter — accepted mime types', () => {
    it('should call callback with (null, true) for application/pdf', () => {
      // Arrange
      const callback = jest.fn();

      // Act
      fileFilter(stubRequest, makeFile(PDF_MIME_TYPE), callback);

      // Assert
      expect(callback).toHaveBeenCalledWith(null, true);
    });

    it('should call callback with (null, true) for application/vnd.openxmlformats-officedocument.wordprocessingml.document', () => {
      // Arrange
      const callback = jest.fn();

      // Act
      fileFilter(stubRequest, makeFile(NEW_WORD_MIME_TYPE), callback);

      // Assert
      expect(callback).toHaveBeenCalledWith(null, true);
    });

    it('should call callback with (null, true) for application/msword (legacy .doc)', () => {
      // Arrange
      const callback = jest.fn();

      // Act
      fileFilter(stubRequest, makeFile(MSWORD_MIME_TYPE), callback);

      // Assert
      expect(callback).toHaveBeenCalledWith(null, true);
    });
  });

  describe('fileFilter — rejected mime types', () => {
    it('should call callback with a BadRequestException for image/png', () => {
      // Arrange
      const callback = jest.fn();

      // Act
      fileFilter(stubRequest, makeFile('image/png'), callback);

      // Assert
      expect(callback).toHaveBeenCalledTimes(1);
      const [error, accepted] = callback.mock.calls[0] as [
        Error | null,
        boolean,
      ];
      expect(error).toBeInstanceOf(BadRequestException);
      expect(accepted).toBe(false);
    });

    it('should call callback with a BadRequestException for text/plain', () => {
      // Arrange
      const callback = jest.fn();

      // Act
      fileFilter(stubRequest, makeFile('text/plain'), callback);

      // Assert
      const [error, accepted] = callback.mock.calls[0] as [
        Error | null,
        boolean,
      ];
      expect(error).toBeInstanceOf(BadRequestException);
      expect(accepted).toBe(false);
    });

    it('should include UNSUPPORTED_FILE_TYPE in the exception message', () => {
      // Arrange
      const callback = jest.fn();
      const badMime = 'application/octet-stream';

      // Act
      fileFilter(stubRequest, makeFile(badMime), callback);

      // Assert
      const [error] = callback.mock.calls[0] as [BadRequestException];
      expect(error.message).toContain(UNSUPPORTED_FILE_TYPE);
    });

    it('should include the rejected mime type in the exception message', () => {
      // Arrange
      const callback = jest.fn();
      const badMime = 'image/jpeg';

      // Act
      fileFilter(stubRequest, makeFile(badMime), callback);

      // Assert
      const [error] = callback.mock.calls[0] as [BadRequestException];
      expect(error.message).toContain(badMime);
    });

    it('should include the accepted formats in the exception message', () => {
      // Arrange
      const callback = jest.fn();

      // Act
      fileFilter(stubRequest, makeFile('video/mp4'), callback);

      // Assert
      const [error] = callback.mock.calls[0] as [BadRequestException];
      expect(error.message).toContain(ACCEPTED_FILE_FORMATS.join());
    });

    it('should not call callback with (null, true) for an invalid type', () => {
      // Arrange
      const callback = jest.fn();

      // Act
      fileFilter(stubRequest, makeFile('application/zip'), callback);

      // Assert — second argument must not be true
      const [, accepted] = callback.mock.calls[0] as [Error | null, boolean];
      expect(accepted).not.toBe(true);
    });
  });
});
