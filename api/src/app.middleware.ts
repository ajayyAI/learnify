import { INestApplication } from '@nestjs/common';
import { toNodeHandler } from 'better-auth/node';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppConfigService } from './core/config/config.service';

import { AuthService } from './features/auth/auth.service';

export const setupMiddleware = (app: INestApplication) => {
  const configService = app.get(AppConfigService);

  // Security middlewares
  app.use(
    helmet({
      contentSecurityPolicy: configService.isProd(),
      crossOriginEmbedderPolicy: configService.isProd(),
    }),
  );

  // Compression
  app.use(compression());

  // Cookie parser
  app.use(cookieParser());

  // CORS Configuration
  const isProduction = configService.isProd();
  const corsOrigins = isProduction
    ? configService.getStringArray('CORS_ORIGINS')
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
