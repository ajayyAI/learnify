import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { toNodeHandler } from 'better-auth/node';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { Config } from './core/config/validation.schema';
import { AuthService } from './features/auth/auth.service';

export const setupMiddleware = (app: INestApplication) => {
  const configService = app.get(ConfigService) as ConfigService<Config>;

  // Security middlewares
  app.use(
    helmet({
      contentSecurityPolicy: configService.get('NODE_ENV') === 'production',
      crossOriginEmbedderPolicy: configService.get('NODE_ENV') === 'production',
    }),
  );

  // Compression
  app.use(compression());

  // Cookie parser
  app.use(cookieParser());

  // CORS Configuration
  const isProduction = configService.get('NODE_ENV') === 'production';
  const corsOrigins = isProduction
    ? configService.get('CORS_ORIGINS', '').split(',').filter(Boolean)
    : ['*'];

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);

      if (corsOrigins.includes(origin) || !isProduction) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Authorization',
      'Content-Type',
      'Accept',
      'Origin',
      'X-Requested-With',
      'X-Request-Id',
    ],
    exposedHeaders: ['Content-Range', 'X-Total-Count'],
    credentials: true,
    maxAge: 86400,
  });

  // Better-auth handler
  const expressApp = app.getHttpAdapter().getInstance();
  const authService = app.get(AuthService);
  expressApp.all('/api/auth/*', toNodeHandler(authService.auth));

  return app;
};
