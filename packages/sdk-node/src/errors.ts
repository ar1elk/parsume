export class ParsumeError extends Error {
  public readonly statusCode: number;
  public readonly errorType: string;

  constructor(statusCode: number, message: string, errorType: string) {
    super(message);
    this.name = "ParsumeError";
    this.statusCode = statusCode;
    this.errorType = errorType;
  }
}
