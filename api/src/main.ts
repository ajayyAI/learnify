import { join } from 'node:path';
import { VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { setupMiddleware } from './app.middleware';
import { AppModule } from './app.module';
import { AppConfigService } from './core/config/config.service';
import { setupApiDocumentation } from './docs';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
    bufferLogs: true,
  });
  app.set('trust proxy', true);

  // Use Pino Logger
  app.useLogger(app.get(Logger));

  // Validate required configuration
  const configService = app.get(AppConfigService);
  const requiredKeys = ['DATABASE_URL', 'RESEND_API_KEY'] as const;
  requiredKeys.forEach((k) => configService.getRequired(k));

  // Global prefix and versioning
  app.setGlobalPrefix(configService.get('API_PREFIX'));
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: configService.get('API_VERSION'),
  });

  // Setup middleware
  setupMiddleware(app);

  // Setup Scalar documentation
  setupApiDocumentation(app, configService);

  // Serve favicon.ico
  app.use('/favicon.ico', (_, res) => {
    res.sendFile(join(process.cwd(), 'public', 'favicon.ico'));
  });

  const port = configService.get('PORT');
  await app.listen(port);

  const logger = app.get(Logger);
  logger.log(`Application is running on: http://localhost:${port}`);
  logger.log(`Health check endpoint: http://localhost:${port}/api/v1/health`);
  logger.log(`Auth documentation: http://localhost:${port}/api/auth/reference`);
  logger.log(
    `API documentation: http://localhost:${port}/${configService.get('API_PREFIX')}/reference`,
  );

  const signals = ['SIGTERM', 'SIGINT', 'SIGUSR2'];

  for (const signal of signals) {
    process.on(signal, async () => {
      logger.log(`Received ${signal} signal. Starting graceful shutdown...`);

      try {
        await app.close();
        logger.log('Application shut down successfully');
        process.exit(0);
      } catch (error) {
        logger.error('Error during application shutdown', error);
        process.exit(1);
      }
    });
  }
}

bootstrap().catch((err) => {
  // biome-ignore lint/suspicious/noConsole: <explanation>
  console.error('Error starting application:', err);
  process.exit(1);
});
