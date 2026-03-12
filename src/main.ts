import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import {
  ALLOWED_HEADERS,
  API_DESCRIPTION,
  API_VERSION,
  CORS_ENABLED_METHODS,
  DEFAULT_LISTENING_PORT,
  RAPID_API_KEY_NAME,
} from './consts';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors({
    origin: '*',
    methods: CORS_ENABLED_METHODS,
    allowedHeaders: ALLOWED_HEADERS,
  });

  const config = new DocumentBuilder()
    .setTitle('Resume Parser API')
    .setDescription(API_DESCRIPTION)
    .setVersion(API_VERSION)
    .addTag('Resume', 'Resume parsing and analysis endpoints')
    .addApiKey(
      { type: 'apiKey', name: 'X-RapidAPI-Key', in: 'header' },
      RAPID_API_KEY_NAME,
    )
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

  console.log(`🚀 Resume Parser API running on port ${port}`);
  console.log(`📚 Swagger docs available at http://localhost:${port}/docs`);
}
bootstrap();
