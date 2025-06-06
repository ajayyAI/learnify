import { join } from 'node:path';
import {
  Logger,
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import type {
  Request as ExpressRequest,
  Response as ExpressResponse,
} from 'express';
import express from 'express';
import { AppConfigService } from './core/config/config.service';
import { CoreModule } from './core/core.module';
import { FeaturesModule } from './features/features.module';

interface RequestWithRawBody extends ExpressRequest {
  rawBody?: Buffer;
}

@Module({
  imports: [
    CoreModule,
    FeaturesModule,
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'public'),
      serveRoot: '/',
      exclude: ['/api/*'],
      serveStaticOptions: {
        index: false,
        fallthrough: true,
      },
    }),
  ],
})
export class AppModule implements NestModule {
  private readonly logger = new Logger(AppModule.name);

  constructor(private readonly configService: AppConfigService) {}

  public configure(consumer: MiddlewareConsumer): void {
    const apiPrefix = this.configService.get('API_PREFIX');
    const apiVersion = this.configService.get('API_VERSION');

    const webhookPaths = [
      `v${apiVersion}/payments/webhook`,
      `v${apiVersion}/mux/webhook`,
    ];

    webhookPaths.forEach((controllerRelativePath) => {
      const conceptualFullPath = `/${apiPrefix}/${controllerRelativePath}`;

      this.logger.log(
        `[AppModule] Applying raw-body JSON middleware to POST ${conceptualFullPath}`,
      );

      consumer
        .apply(
          express.json({
            limit: '50mb',
            verify: (
              req: RequestWithRawBody,
              _res: ExpressResponse,
              buf: Buffer,
              _encoding: string,
            ) => {
              this.logger.log(
                `[express.json.verify] ${req.method} ${req.originalUrl} — captured rawBody (${buf.length} bytes)`,
              );
              req.rawBody = buf;
            },
          }),
        )
        .forRoutes({
          path: controllerRelativePath,
          method: RequestMethod.POST,
        });
    });
  }
}
