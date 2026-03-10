import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DocumentService } from './document/document.service';
import { ResumeService } from './resume/resume.service';

@Module({
  imports: [ConfigModule.forRoot()],
  controllers: [],
  providers: [DocumentService, ResumeService],
})
export class AppModule {}
