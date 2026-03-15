export type ActionResult<TResult = string, TError = string> =
  | { result: TResult; error?: undefined }
  | { result?: undefined; error: TError };
