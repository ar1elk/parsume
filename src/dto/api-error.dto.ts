import { ApiProperty } from '@nestjs/swagger';

export class ApiErrorDto {
  @ApiProperty({ example: 400 })
  statusCode: number;
  @ApiProperty({ example: 'Bad Request' })
  error: string;
  @ApiProperty({
    example: 'Invalid file type. Accepted: PDF (.pdf), Word (.docx, .doc)',
  })
  message: string;
}
