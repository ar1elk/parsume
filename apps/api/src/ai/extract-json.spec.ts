import { extractJSON } from './extract-json';

describe('extractJSON', () => {
  it('should extract clean JSON as-is', () => {
    const json = '{"name": "John"}';
    expect(extractJSON(json)).toBe(json);
  });

  it('should extract JSON from markdown fences', () => {
    const raw = '```json\n{"name": "John"}\n```';
    expect(extractJSON(raw)).toBe('{"name": "John"}');
  });

  it('should extract JSON with leading text', () => {
    const raw = 'Here is the analysis:\n{"score": 85}';
    expect(extractJSON(raw)).toBe('{"score": 85}');
  });

  it('should extract JSON with trailing text', () => {
    const raw = '{"score": 85}\n\nLet me know if you need changes.';
    expect(extractJSON(raw)).toBe('{"score": 85}');
  });

  it('should extract JSON with both leading and trailing text', () => {
    const raw =
      'Here is the result:\n```json\n{"score": 85}\n```\nHope this helps!';
    expect(extractJSON(raw)).toBe('{"score": 85}');
  });

  it('should handle nested objects', () => {
    const json = '{"a": {"b": {"c": 1}}}';
    const raw = `Some text\n${json}\nMore text`;
    expect(extractJSON(raw)).toBe(json);
  });

  it('should handle braces inside strings', () => {
    const json = '{"message": "use {curly} braces"}';
    expect(extractJSON(json)).toBe(json);
  });

  it('should handle escaped quotes inside strings', () => {
    const json = '{"message": "he said \\"hello\\""}';
    expect(extractJSON(json)).toBe(json);
  });

  it('should throw if no JSON object found', () => {
    expect(() => extractJSON('no json here')).toThrow(
      'No JSON object found in response',
    );
  });

  it('should throw if JSON object is unterminated', () => {
    expect(() => extractJSON('{"name": "John"')).toThrow(
      'Unterminated JSON object in response',
    );
  });
});
