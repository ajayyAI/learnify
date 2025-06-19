import { Injectable } from '@nestjs/common';
import { HelmetOptions } from 'helmet';
import { AppConfigService } from './config.service';

@Injectable()
export class SecurityConfigService {
  constructor(private readonly configService: AppConfigService) {}

  getHelmetOptions(): HelmetOptions {
    const isProduction = this.configService.isProd();

    return {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            ...(isProduction ? [] : ["'unsafe-eval'", "'unsafe-inline'"]),
          ],
          styleSrc: [
            "'self'",
            "'unsafe-inline'",
            'https://fonts.googleapis.com',
          ],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
          connectSrc: ["'self'", ...(isProduction ? [] : ['ws:', 'wss:'])],
          frameSrc: ["'none'"],
          objectSrc: ["'none'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          ...(isProduction ? { upgradeInsecureRequests: [] } : {}),
        },
        reportOnly: !isProduction,
      },
      crossOriginEmbedderPolicy: { policy: 'require-corp' },
      crossOriginOpenerPolicy: { policy: 'same-origin' },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      originAgentCluster: true,
      referrerPolicy: {
        policy: ['no-referrer', 'strict-origin-when-cross-origin'],
      },
      strictTransportSecurity: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: isProduction,
      },
      xContentTypeOptions: true,
      xDnsPrefetchControl: { allow: false },
      xDownloadOptions: true,
      xFrameOptions: { action: 'deny' },
      xPermittedCrossDomainPolicies: { permittedPolicies: 'none' },
      hidePoweredBy: true,
      xXssProtection: false,
    };
  }
}
