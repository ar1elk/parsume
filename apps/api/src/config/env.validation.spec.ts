import 'reflect-metadata';
import { validate } from './env.validation';

const VALID_BASE = {
  SUPABASE_URL: 'https://abc.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-key-value',
  SUPABASE_ANON_KEY: 'anon-key-value',
  REDIS_URL: 'redis://localhost:6379',
  POLAR_ACCESS_TOKEN: 'polar_oat_test',
  POLAR_WEBHOOK_SECRET: 'whsec_test',
  POLAR_SERVER: 'sandbox',
  POLAR_PRODUCT_STARTER_PACK: 'prod_starter_pack',
  POLAR_PRODUCT_STARTER: 'prod_starter',
  POLAR_PRODUCT_PRO: 'prod_pro',
  POLAR_PRODUCT_BUSINESS: 'prod_business',
  WEB_URL: 'http://localhost:3001',
};

describe('validate (env.validation)', () => {
  describe('valid configurations', () => {
    it('should return validated config for a valid production config', () => {
      const config = {
        ...VALID_BASE,
        NODE_ENV: 'production',
        ANTHROPIC_API_KEY: 'sk-ant-test',
      };

      const result = validate(config);

      expect(result.NODE_ENV).toBe('production');
      expect(result.ANTHROPIC_API_KEY).toBe('sk-ant-test');
      expect(result.SUPABASE_URL).toBe(VALID_BASE.SUPABASE_URL);
      expect(result.SUPABASE_SERVICE_ROLE_KEY).toBe(
        VALID_BASE.SUPABASE_SERVICE_ROLE_KEY,
      );
    });

    it('should return validated config for a valid development config', () => {
      const config = {
        ...VALID_BASE,
        NODE_ENV: 'development',
        GEMINI_API_KEY: 'gemini-key-test',
      };

      const result = validate(config);

      expect(result.NODE_ENV).toBe('development');
      expect(result.GEMINI_API_KEY).toBe('gemini-key-test');
    });

    it('should coerce PORT string to number', () => {
      const config = {
        ...VALID_BASE,
        NODE_ENV: 'production',
        ANTHROPIC_API_KEY: 'sk-ant-test',
        PORT: '8080',
      };

      const result = validate(config);

      expect(result.PORT).toBe(8080);
      expect(typeof result.PORT).toBe('number');
    });

    it('should coerce MAX_FILE_SIZE_MB string to number', () => {
      const config = {
        ...VALID_BASE,
        NODE_ENV: 'production',
        ANTHROPIC_API_KEY: 'sk-ant-test',
        MAX_FILE_SIZE_MB: '25',
      };

      const result = validate(config);

      expect(result.MAX_FILE_SIZE_MB).toBe(25);
      expect(typeof result.MAX_FILE_SIZE_MB).toBe('number');
    });

    it('should accept optional CORS_ORIGINS when provided', () => {
      const config = {
        ...VALID_BASE,
        NODE_ENV: 'production',
        ANTHROPIC_API_KEY: 'sk-ant-test',
        CORS_ORIGINS: 'https://example.com,https://app.example.com',
      };

      const result = validate(config);

      expect(result.CORS_ORIGINS).toBe(
        'https://example.com,https://app.example.com',
      );
    });
  });

  describe('missing required fields', () => {
    it('should throw when SUPABASE_URL is missing', () => {
      const config = {
        SUPABASE_SERVICE_ROLE_KEY: 'service-role-key-value',
        SUPABASE_ANON_KEY: 'anon-key-value',
        REDIS_URL: 'redis://localhost:6379',
        NODE_ENV: 'production',
        ANTHROPIC_API_KEY: 'sk-ant-test',
      };

      expect(() => validate(config)).toThrow('Environment validation failed');
    });

    it('should throw when REDIS_URL is missing', () => {
      const config = {
        ...VALID_BASE,
        REDIS_URL: undefined,
        NODE_ENV: 'production',
        ANTHROPIC_API_KEY: 'sk-ant-test',
      };

      expect(() => validate(config)).toThrow('Environment validation failed');
    });

    it('should throw when SUPABASE_SERVICE_ROLE_KEY is missing', () => {
      const config = {
        SUPABASE_URL: 'https://abc.supabase.co',
        SUPABASE_ANON_KEY: 'anon-key-value',
        REDIS_URL: 'redis://localhost:6379',
        NODE_ENV: 'production',
        ANTHROPIC_API_KEY: 'sk-ant-test',
      };

      expect(() => validate(config)).toThrow('Environment validation failed');
    });
  });

  describe('API key requirements by environment', () => {
    it('should throw when GEMINI_API_KEY is missing in development', () => {
      const config = {
        ...VALID_BASE,
        NODE_ENV: 'development',
        ANTHROPIC_API_KEY: 'sk-ant-test',
        // GEMINI_API_KEY intentionally omitted
      };

      expect(() => validate(config)).toThrow(
        'GEMINI_API_KEY is required in development',
      );
    });

    it('should throw when ANTHROPIC_API_KEY is missing in production', () => {
      const config = {
        ...VALID_BASE,
        NODE_ENV: 'production',
        // ANTHROPIC_API_KEY intentionally omitted
      };

      expect(() => validate(config)).toThrow(
        'ANTHROPIC_API_KEY is required in production',
      );
    });

    it('should throw when ANTHROPIC_API_KEY is missing when NODE_ENV is not set', () => {
      const config = {
        ...VALID_BASE,
        // NODE_ENV intentionally omitted — treated as non-dev
        // ANTHROPIC_API_KEY intentionally omitted
      };

      expect(() => validate(config)).toThrow(
        'ANTHROPIC_API_KEY is required in production',
      );
    });

    it('should not require ANTHROPIC_API_KEY in development when GEMINI_API_KEY is present', () => {
      const config = {
        ...VALID_BASE,
        NODE_ENV: 'development',
        GEMINI_API_KEY: 'gemini-key-test',
        // ANTHROPIC_API_KEY intentionally omitted
      };

      expect(() => validate(config)).not.toThrow();
    });

    it('should not require GEMINI_API_KEY in production when ANTHROPIC_API_KEY is present', () => {
      const config = {
        ...VALID_BASE,
        NODE_ENV: 'production',
        ANTHROPIC_API_KEY: 'sk-ant-test',
        // GEMINI_API_KEY intentionally omitted
      };

      expect(() => validate(config)).not.toThrow();
    });
  });
});
