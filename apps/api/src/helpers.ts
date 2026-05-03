import {
  CONVERSION_RADIX,
  DEFAULT_MAX_FILE_SIZE_MB,
  DEFAULT_MAX_FILE_SIZE_MB_FALLBACK,
  MB_TO_BYTES_CONVERSION,
} from './consts';

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export function getMaxFileSizeBytes(): number {
  const parsedFileSize =
    parseInt(
      process.env.MAX_FILE_SIZE_MB || DEFAULT_MAX_FILE_SIZE_MB,
      CONVERSION_RADIX,
    ) * MB_TO_BYTES_CONVERSION;

  return isNaN(parsedFileSize)
    ? DEFAULT_MAX_FILE_SIZE_MB_FALLBACK * MB_TO_BYTES_CONVERSION
    : parsedFileSize;
}
