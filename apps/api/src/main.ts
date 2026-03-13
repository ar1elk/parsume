import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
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
  const app = await NestFactory.create(AppModule);

  app.use(helmet());

  app.useGlobalFilters(new GlobalExceptionFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const corsOrigins = process.env.CORS_ORIGINS || '*';
  app.enableCors({
    origin: corsOrigins === '*' ? '*' : corsOrigins.split(','),
    methods: CORS_ENABLED_METHODS,
    allowedHeaders: ALLOWED_HEADERS,
  });

  const config = new DocumentBuilder()
    .setTitle('Resume Parser API')
    .setDescription(API_DESCRIPTION)
    .setVersion(API_VERSION)
    .addTag('Resume', 'Resume parsing and analysis endpoints')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, {
    customSiteTitle: 'Resume Parser API Docs',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
    },
  });

  const port = process.env.PORT || DEFAULT_LISTENING_PORT;
  await app.listen(port);

  console.log(`Resume Parser API running on port ${port}`);
  console.log(`Swagger docs available at http://localhost:${port}/docs`);
}
void bootstrap();
