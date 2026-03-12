import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ClaudeService } from './claude/claude.service';
import { DocumentService } from './document/document.service';
import { ResumeController } from './resume/resume.controller';
import { ResumeService } from './resume/resume.service';

@Module({
  imports: [ConfigModule.forRoot()],
  controllers: [ResumeController],
  providers: [ClaudeService, DocumentService, ResumeService],
})
export class AppModule {}
