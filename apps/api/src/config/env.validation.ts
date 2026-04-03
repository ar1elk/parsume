import { plainToInstance, Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  validateSync,
} from 'class-validator';

const DEVELOPMENT_ENV = 'development';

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

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  REDIS_URL?: string;

  // Grow (Meshulam) payment processor — optional, billing non-functional without them
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  GROW_USER_ID?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  GROW_API_KEY?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  GROW_PAGE_CODE?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  GROW_PAGE_CODE_RECURRING?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  GROW_BASE_URL?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  API_URL?: string;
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
