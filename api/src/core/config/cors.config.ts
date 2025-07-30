import { Injectable, Logger } from '@nestjs/common';
import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';
import { AppConfigService } from './config.service';

@Injectable()
export class CorsConfigService {
  private readonly logger = new Logger(CorsConfigService.name);

  constructor(private readonly configService: AppConfigService) {}

  getCorsOptions(): CorsOptions {
    const isProduction = this.configService.isProd();
    const corsOrigins = isProduction
      ? this.configService.getStringArray('CORS_ORIGINS')
      : [
          'http://localhost:3000',
          'http://localhost:3002',
          'http://localhost:3001',
          'http://127.0.0.1:3000',
          'http://127.0.0.1:3001',
          'http://127.0.0.1:3002',
        ];

    return {
      origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, Postman, etc.)
        if (!origin) {
          return callback(null, true);
        }

        if (corsOrigins.includes(origin) || !isProduction) {
          return callback(null, true);
        }

        // Log potential CORS violations for monitoring
        this.logger.warn(`CORS violation attempt from origin: ${origin}`);
        return callback(new Error('Not allowed by CORS policy'));
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Authorization',
        'Content-Type',
        'Accept',
        'Origin',
        'X-Requested-With',
        'X-Request-ID',
        'X-API-Key',
        'Cache-Control',
      ],
      exposedHeaders: [
        'Content-Range',
        'X-Total-Count',
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
        'X-RateLimit-Reset',
        'X-Request-ID',
        'X-Correlation-ID',
        'X-API-Version',
      ],
      credentials: true,
      maxAge: 86400, // 24 hours
      optionsSuccessStatus: 204,
    };
  }
}
