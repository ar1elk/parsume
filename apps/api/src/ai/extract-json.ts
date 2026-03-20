import {
  NO_JSON_OBJECT_FOUND,
  UNTERMINATED_JSON_OBJECT,
} from './extract-json.constants';

/**
 * Extracts a JSON object from a raw AI response string.
 * Handles markdown fences, leading/trailing text, and other non-JSON content
 * by finding the first `{` and its matching closing `}` via brace counting.
 */
export function extractJSON(raw: string): string {
  const start = raw.indexOf('{');
  if (start === -1) {
    throw new Error(NO_JSON_OBJECT_FOUND);
  }

  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = start; i < raw.length; i++) {
    const char = raw[i];

    if (escape) {
      escape = false;
      continue;
    }

    if (char === '\\' && inString) {
      escape = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (char === '{') depth++;
    if (char === '}') depth--;

    if (depth === 0) {
      return raw.slice(start, i + 1);
    }
  }

  throw new Error(UNTERMINATED_JSON_OBJECT);
}
