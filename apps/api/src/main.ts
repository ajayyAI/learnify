import { join } from "node:path";
import { VersioningType } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Logger } from "nestjs-pino";
import { setupMiddleware } from "./app.middleware";
import { AppModule } from "./app.module";
import { AppConfigService } from "./core/config/config.service";
import { setupApiDocumentation } from "./docs";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  app.set("trust proxy", true);

  // Use Pino Logger
  app.useLogger(app.get(Logger));

  // Global prefix and versioning
  const configService = app.get(AppConfigService);
  app.setGlobalPrefix(configService.get("API_PREFIX"));
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: configService.get("API_VERSION"),
  });

  // Serve static files
  app.useStaticAssets(join(__dirname, "..", "public"));

  // Setup middleware
  setupMiddleware(app);

  // Setup Scalar documentation
  setupApiDocumentation(app, configService);

  const port = configService.get("PORT");
  await app.listen(port);

  app.get(Logger).log(`Application is running on: http://localhost:${port}`);
  app
    .get(Logger)
    .log(`Health check endpoint: http://localhost:${port}/api/v1/health`);
  app
    .get(Logger)
    .log(`Auth documentation: http://localhost:${port}/api/auth/reference`);
  app
    .get(Logger)
    .log(
      `API documentation: http://localhost:${port}/${configService.get("API_PREFIX")}/reference`,
    );
}

bootstrap();
