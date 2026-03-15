import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import {
  ALLOWED_HEADERS,
  API_DESCRIPTION,
  API_VERSION,
  CORS_ENABLED_METHODS,
  DEFAULT_LISTENING_PORT,
} from './consts';
import { GlobalExceptionFilter } from './filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    rawBody: true,
  });

  app.useLogger(app.get(Logger));
  app.use(helmet());
  app.useGlobalFilters(new GlobalExceptionFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const corsOrigins = process.env.CORS_ORIGINS;
  app.enableCors({
    origin: corsOrigins ? corsOrigins.split(',') : false,
    methods: CORS_ENABLED_METHODS,
    allowedHeaders: ALLOWED_HEADERS,
  });

  const config = new DocumentBuilder()
    .setTitle('Cheetah-Res API')
    .setDescription(API_DESCRIPTION)
    .setVersion(API_VERSION)
    .addTag('Resume', 'Resume parsing and analysis endpoints')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, {
    customSiteTitle: 'Cheetah-Res API Docs',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
    },
  });

  const port = process.env.PORT || DEFAULT_LISTENING_PORT;
  await app.listen(port);

  const logger = app.get(Logger);
  logger.log(`Resume Parser API running on port ${port}`);
  logger.log(`Swagger docs available at http://localhost:${port}/docs`);
}
void bootstrap();
