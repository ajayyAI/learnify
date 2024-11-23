import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from 'nestjs-pino';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { validationSchema } from './config/validation.schema';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  
  // Use Pino Logger
  app.useLogger(app.get(Logger));
  
  // Global prefix and versioning
  const config = validationSchema.parse(process.env);
  app.setGlobalPrefix(config.API_PREFIX);
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: config.API_VERSION,
  });

  // Serve static files
  app.useStaticAssets(join(__dirname, '..', 'public'));

  // Security
  app.use(helmet());
  app.use(compression());
  app.use(cookieParser());

  app.enableCors({
    origin: "*",
    methods: ["GET", "PATCH", "DELETE", "HEAD", "POST", "PUT", "OPTIONS"],
    allowedHeaders: [
      "Accept",
      "Authorization",
      "Content-Type",
      "Origin",
    ],
    maxAge: 86_400,
  });

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const port = config.PORT;
  await app.listen(port);
  
  app.get(Logger).log(`Application is running on: http://localhost:${port}`);
  app.get(Logger).log(`Health check endpoint: http://localhost:${port}/api/v1/health`);
}

bootstrap();
