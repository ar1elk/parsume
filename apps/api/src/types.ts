export type TextResolver = Record<string, (file: Buffer) => Promise<string>>;
