import type { Server } from 'node:http';
import { join } from 'node:path';
import { VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import * as express from 'express';
import { Logger } from 'nestjs-pino';
import { setupMiddleware } from './app.middleware';
import { AppModule } from './app.module';
import { AppConfigService } from './core/config/config.service';
import { RawBodyRequest, createRawBodyParser } from './core/middlewares';
import { setupApiDocumentation } from './docs';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
    bufferLogs: true,
  });

  // Trust proxy - important for rate limiting and IP detection
  app.set('trust proxy', 1);

  // Use Pino Logger
  app.useLogger(app.get(Logger));

  // Get configuration service
  const configService = app.get(AppConfigService);

  // Global prefix and versioning
  app.setGlobalPrefix(configService.get('API_PREFIX'));
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: configService.get('API_VERSION'),
  });

  // Setup enhanced middleware (this must come before body parsers)
  setupMiddleware(app);

  // Configure webhook endpoints with raw body parsing
  setupWebhookMiddleware(app);

  // Configure standard body parsers for other routes
  app.use(
    express.urlencoded({
      limit: '1mb',
      extended: true,
      parameterLimit: 100,
    }),
  );

  app.use(
    express.json({
      limit: '1mb',
    }),
  );

  // HTTP Parameter Pollution protection
  const hpp = require('hpp');
  app.use(
    hpp({
      whitelist: ['tags', 'categories'],
    }),
  );

  // Setup Scalar documentation
  setupApiDocumentation(app, configService);

  // Serve favicon.ico with security headers
  app.use('/favicon.ico', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=31536000');
    res.setHeader('Content-Type', 'image/x-icon');
    res.sendFile(join(process.cwd(), 'public', 'favicon.ico'));
  });

  // Security: Disable x-powered-by header globally
  app.disable('x-powered-by');

  // Start server with graceful shutdown
  const port = configService.get('PORT');
  const server = await app.listen(port);

  // Configure server timeouts for security
  server.requestTimeout = 30000; // 30 seconds
  server.headersTimeout = 31000; // Slightly higher than request timeout
  server.keepAliveTimeout = 30000;

  const logger = app.get(Logger);
  logStartupInfo(logger, port, configService);

  // Setup graceful shutdown
  setupGracefulShutdown(app, server, logger);

  return { app, server };
}

function setupWebhookMiddleware(app: NestExpressApplication) {
  const defaultWebhookMiddleware = createRawBodyParser();
  const muxWebhookMiddleware = createRawBodyParser({ limit: '5mb' });

  // Configure webhook endpoints with raw body parsing
  app.use(
    '/api/v1/payments/webhook',
    defaultWebhookMiddleware,
    (req: RawBodyRequest, res, next) => {
      if (!req.rawBodyBuffer) {
        return res.status(400).json({ error: 'Raw body required' });
      }
      next();
    },
  );

  // MUX webhooks with specific limits
  app.use(
    '/api/v1/mux/webhook',
    muxWebhookMiddleware,
    (req: RawBodyRequest, res, next) => {
      if (!req.rawBodyBuffer) {
        return res.status(400).json({ error: 'Raw body required' });
      }
      next();
    },
  );
}

function logStartupInfo(
  logger: Logger,
  port: number,
  configService: AppConfigService,
) {
  logger.log(`🚀 Application is running on: http://localhost:${port}`);
  logger.log(
    `🏥 Health check endpoint: http://localhost:${port}/api/v1/health`,
  );
  logger.log(
    `🔐 Auth documentation: http://localhost:${port}/api/auth/reference`,
  );
  logger.log(
    `📚 API documentation: http://localhost:${port}/${configService.get('API_PREFIX')}/reference`,
  );

  // Log security configuration status
  if (configService.isProd()) {
    logger.log('🔒 Production security features enabled');
  } else {
    logger.warn('⚠️  Development mode - some security features are relaxed');
  }
}

function setupGracefulShutdown(
  app: NestExpressApplication,
  server: Server,
  logger: Logger,
) {
  const signals = ['SIGTERM', 'SIGINT', 'SIGUSR2'];

  for (const sig of signals) {
    process.on(sig, async () => {
      logger.log(`🛑 Received ${sig}. Starting graceful shutdown…`);

      try {
        // Close server first
        server.close(async () => {
          try {
            await app.close();
            logger.log('✅ Application shut down successfully');
            process.exit(0);
          } catch (err) {
            logger.error('❌ Error during shutdown', err);
            process.exit(1);
          }
        });

        // Force shutdown after 30 seconds
        setTimeout(() => {
          logger.error('⏰ Forced shutdown due to timeout');
          process.exit(1);
        }, 30000);
      } catch (err) {
        logger.error('❌ Error during shutdown', err);
        process.exit(1);
      }
    });
  }

  // Handle uncaught exceptions and unhandled rejections
  process.on('uncaughtException', (err) => {
    logger.fatal('💥 Uncaught Exception:', err);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason, promise) => {
    logger.fatal('💥 Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
  });
}

bootstrap().catch((err) => {
  // biome-ignore lint/suspicious/noConsole: <explanation>
  console.error('💥 Error starting application:', err);
  process.exit(1);
});
