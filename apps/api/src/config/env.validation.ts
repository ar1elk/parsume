import { plainToInstance, Type } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  validateSync,
} from 'class-validator';

const DEVELOPMENT_ENV = 'development';
const POLAR_SERVER_VALUES = ['sandbox', 'production'] as const;

export class EnvironmentVariables {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  ANTHROPIC_API_KEY?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  GEMINI_API_KEY?: string;

  @IsString()
  @IsNotEmpty()
  SUPABASE_URL: string;

  @IsString()
  @IsNotEmpty()
  SUPABASE_SERVICE_ROLE_KEY: string;

  @IsString()
  @IsNotEmpty()
  SUPABASE_ANON_KEY: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  PORT?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  MAX_FILE_SIZE_MB?: number;

  @IsOptional()
  @IsString()
  CORS_ORIGINS?: string;

  @IsOptional()
  @IsString()
  NODE_ENV?: string;

  @IsString()
  @IsNotEmpty()
  REDIS_URL: string;

  @IsString()
  @IsNotEmpty()
  POLAR_ACCESS_TOKEN: string;

  @IsString()
  @IsNotEmpty()
  POLAR_WEBHOOK_SECRET: string;

  @IsIn(POLAR_SERVER_VALUES)
  POLAR_SERVER: (typeof POLAR_SERVER_VALUES)[number];

  @IsString()
  @IsNotEmpty()
  POLAR_PRODUCT_STARTER_PACK: string;

  @IsString()
  @IsNotEmpty()
  POLAR_PRODUCT_STARTER: string;

  @IsString()
  @IsNotEmpty()
  POLAR_PRODUCT_PRO: string;

  @IsString()
  @IsNotEmpty()
  POLAR_PRODUCT_BUSINESS: string;

  @IsUrl({ require_tld: false })
  WEB_URL: string;
}

export function validate(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    throw new Error(`Environment validation failed:\n${errors.toString()}`);
  }

  const isDev = validatedConfig.NODE_ENV === DEVELOPMENT_ENV;

  if (isDev && !validatedConfig.GEMINI_API_KEY) {
    throw new Error(
      'Environment validation failed: GEMINI_API_KEY is required in development',
    );
  }

  if (!isDev && !validatedConfig.ANTHROPIC_API_KEY) {
    throw new Error(
      'Environment validation failed: ANTHROPIC_API_KEY is required in production',
    );
  }

  return validatedConfig;
}
