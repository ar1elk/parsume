import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

const DEFAULT_KEY_NAME = 'Default';
const MIN_KEY_NAME_LENGTH = 1;
const MAX_KEY_NAME_LENGTH = 50;

export class CreateApiKeyDto {
  @ApiPropertyOptional({
    description: 'A label for this API key',
    example: 'Production',
    default: DEFAULT_KEY_NAME,
  })
  @IsOptional()
  @IsString()
  @MinLength(MIN_KEY_NAME_LENGTH)
  @MaxLength(MAX_KEY_NAME_LENGTH)
  name: string = DEFAULT_KEY_NAME;
}
