/**
 * Global setup for all Jest tests (unit + E2E).
 *
 * Polyfills browser APIs required by pdfjs-dist (transitive dependency via pdf-parse).
 * These are never actually used in tests — we inject dummy document services — but
 * the import chain triggers pdfjs-dist module evaluation which requires them.
 */
(globalThis as Record<string, unknown>).DOMMatrix = class DOMMatrix {};
