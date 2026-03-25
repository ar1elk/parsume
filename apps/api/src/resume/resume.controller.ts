import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  API_GAPS_BODY,
  API_MATCH_BODY,
  API_PARSE_BODY,
  API_SCORE_BODY,
  MAX_RESUME_TEXT_LENGTH,
  RESUME_API_GAPS_DESCRIPTION,
  RESUME_API_GAPS_SUMMARY,
  RESUME_API_MATCH_DESCRIPTION,
  RESUME_API_MATCH_SUMMARY,
  RESUME_API_PARSE_DESCRIPTION,
  RESUME_API_SUMMARY as RESUME_API_PARSE_SUMMARY,
  RESUME_API_SCORE_DESCRIPTION,
  RESUME_API_SCORE_SUMMARY,
  RESUME_ROUTE_PREFIX,
} from 'src/consts';
import { ApiErrorDto } from 'src/dto/api-error.dto';
import { GapsResponseDto, GapsResumeRequestDto } from 'src/dto/gaps.dto';
import { MatchResponseDto, MatchResumeRequestDto } from 'src/dto/match.dto';
import { ParsedResumeResponseDto } from 'src/dto/resume.dto';
import { ScoreResponseDto } from 'src/dto/score.dto';
import { fileUploadConfig } from 'src/file-upload-config';
import { ResumeService } from './resume.service';

@ApiBearerAuth()
@ApiTags('Resume')
@Controller(RESUME_ROUTE_PREFIX)
export class ResumeController {
  constructor(private readonly resumeService: ResumeService) {}

  @Post('parse')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor(RESUME_ROUTE_PREFIX, fileUploadConfig))
  @ApiOperation({
    summary: RESUME_API_PARSE_SUMMARY,
    description: RESUME_API_PARSE_DESCRIPTION,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody(API_PARSE_BODY)
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resume parsed successfully',
    type: ParsedResumeResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: `Invalid file type, corrupted file, or extracted text exceeds ${MAX_RESUME_TEXT_LENGTH.toLocaleString()} characters`,
    type: ApiErrorDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Missing or invalid authentication token',
    type: ApiErrorDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Plan quota exceeded',
    type: ApiErrorDto,
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Resume parsing failed',
    type: ApiErrorDto,
  })
  async parse(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ParsedResumeResponseDto> {
    return this.resumeService.parse(file);
  }

  @Post('match')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor(RESUME_ROUTE_PREFIX, fileUploadConfig))
  @ApiOperation({
    summary: RESUME_API_MATCH_SUMMARY,
    description: RESUME_API_MATCH_DESCRIPTION,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody(API_MATCH_BODY)
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Match analysis complete',
    type: MatchResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: `Invalid file, body, or extracted text exceeds ${MAX_RESUME_TEXT_LENGTH.toLocaleString()} characters`,
    type: ApiErrorDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Missing or invalid authentication token',
    type: ApiErrorDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Plan quota exceeded',
    type: ApiErrorDto,
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Match analysis failed',
    type: ApiErrorDto,
  })
  async match(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: MatchResumeRequestDto,
  ): Promise<MatchResponseDto> {
    return this.resumeService.match(file, body.job_description);
  }

  @Post('gaps')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor(RESUME_ROUTE_PREFIX, fileUploadConfig))
  @ApiOperation({
    summary: RESUME_API_GAPS_SUMMARY,
    description: RESUME_API_GAPS_DESCRIPTION,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody(API_GAPS_BODY)
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Gap analysis complete',
    type: GapsResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: `Invalid file, body, or extracted text exceeds ${MAX_RESUME_TEXT_LENGTH.toLocaleString()} characters`,
    type: ApiErrorDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Missing or invalid authentication token',
    type: ApiErrorDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Plan quota exceeded',
    type: ApiErrorDto,
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Gap analysis failed',
    type: ApiErrorDto,
  })
  async gaps(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: GapsResumeRequestDto,
  ): Promise<GapsResponseDto> {
    return this.resumeService.gaps(file, body.job_description);
  }

  @Post('score')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor(RESUME_ROUTE_PREFIX, fileUploadConfig))
  @ApiOperation({
    summary: RESUME_API_SCORE_SUMMARY,
    description: RESUME_API_SCORE_DESCRIPTION,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody(API_SCORE_BODY)
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resume scored successfully',
    type: ScoreResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: `Invalid file type, corrupted file, or extracted text exceeds ${MAX_RESUME_TEXT_LENGTH.toLocaleString()} characters`,
    type: ApiErrorDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Missing or invalid authentication token',
    type: ApiErrorDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Plan quota exceeded',
    type: ApiErrorDto,
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'AI processing error',
    type: ApiErrorDto,
  })
  async score(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ScoreResponseDto> {
    return this.resumeService.score(file);
  }
}
