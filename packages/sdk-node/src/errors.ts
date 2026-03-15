export class CheetahResError extends Error {
  public readonly statusCode: number;
  public readonly errorType: string;

  constructor(statusCode: number, message: string, errorType: string) {
    super(message);
    this.name = "CheetahResError";
    this.statusCode = statusCode;
    this.errorType = errorType;
  }
}
