import { join } from "node:path";
import { ValidationPipe, VersioningType } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Logger } from "nestjs-pino";
import { ConfigService } from "@nestjs/config";
import { setupMiddleware } from "./app.middleware";
import { AppModule } from "./app.module";
import { setupSwagger } from "./swagger";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  app.set('trust proxy', true); 
  
  // Use Pino Logger
  app.useLogger(app.get(Logger));

  // Global prefix and versioning
  const configService = app.get(ConfigService);
  app.setGlobalPrefix(configService.get('API_PREFIX'));
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: configService.get('API_VERSION'),
  });

  // Serve static files
  app.useStaticAssets(join(__dirname, "..", "public"));

  // Setup middleware
  setupMiddleware(app);

  // Setup Swagger documentation
  setupSwagger(app);

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const port = configService.get('PORT');
  await app.listen(port);

  app.get(Logger).log(`Application is running on: http://localhost:${port}`);
  app
    .get(Logger)
    .log(`Health check endpoint: http://localhost:${port}/api/v1/health`);
  app
    .get(Logger)
    .log(
      `API documentation: http://localhost:${port}/${configService.get('API_PREFIX')}/docs`,
    );
}

bootstrap();
