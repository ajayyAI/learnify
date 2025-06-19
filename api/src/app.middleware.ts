import { INestApplication } from '@nestjs/common';
import { toNodeHandler } from 'better-auth/node';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

import { AppConfigService } from './core/config/config.service';
import { CorsConfigService } from './core/config/cors.config';
import { SecurityConfigService } from './core/config/security.config';
import { setupRequestTracking } from './core/utils/request.utils';
import { AuthService } from './features/auth/auth.service';

export const setupMiddleware = (app: INestApplication) => {
  const configService = app.get(AppConfigService);
  const corsConfigService = app.get(CorsConfigService);
  const securityConfigService = app.get(SecurityConfigService);

  // Security Headers with Helmet
  app.use(helmet(securityConfigService.getHelmetOptions()));

  // Compression with optimized filtering for production
  app.use(
    compression({
      filter: (req, res) => {
        if (req.headers['x-no-compression']) {
          return false;
        }
        // Don't compress real-time endpoints
        if (req.url?.includes('/api/ws') || req.url?.includes('/api/events')) {
          return false;
        }
        return compression.filter(req, res);
      },
      level: 6,
      threshold: 1024,
    }),
  );

  // Cookie parser
  app.use(cookieParser());

  // Enhanced request tracking middleware with correlation ID support
  app.use((req, res, next) => {
    setupRequestTracking(req, res);

    // Add correlation ID for distributed tracing
    if (!req.headers['x-correlation-id']) {
      const correlationId = req.headers['x-request-id'] || 'unknown';
      req.headers['x-correlation-id'] = correlationId;
      res.setHeader('X-Correlation-ID', correlationId);
    }

    next();
  });

  // CORS Configuration
  app.enableCors(corsConfigService.getCorsOptions());

  // Additional API headers with enhanced security
  app.use((_req, res, next) => {
    res.setHeader('X-API-Version', configService.get('API_VERSION'));
    res.removeHeader('Server');
    res.removeHeader('X-Powered-By');
    // Note: X-Content-Type-Options and X-Frame-Options are handled by Helmet
    next();
  });

  // Better-auth handler - This MUST come before any body parsing
  const expressApp = app.getHttpAdapter().getInstance();
  const authService = app.get(AuthService);
  expressApp.all('/api/auth/*', toNodeHandler(authService.auth));

  return app;
};
