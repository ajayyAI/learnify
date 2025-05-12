import {
  Logger,
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from "@nestjs/common";
import type {
  Request as ExpressRequest,
  Response as ExpressResponse,
} from "express";
import express from "express";
import { AppConfigService } from "./core/config/config.service";
import { CoreModule } from "./core/core.module";
import { FeaturesModule } from "./features/features.module";

interface RequestWithRawBody extends ExpressRequest {
  rawBody?: Buffer;
}

@Module({
  imports: [CoreModule, FeaturesModule],
})
export class AppModule implements NestModule {
  private readonly logger = new Logger(AppModule.name);
  constructor(private readonly configService: AppConfigService) {}

  public configure(consumer: MiddlewareConsumer): void {
    const apiPrefix: string = this.configService.get("API_PREFIX");
    const apiVersion: string = this.configService.get("API_VERSION");
    const controllerRelativePath = "payments/webhook";

    const pathForWebhookMiddleware = `v${apiVersion}/${controllerRelativePath}`;

    const conceptualFullPath = `/${apiPrefix}/${pathForWebhookMiddleware}`;

    this.logger.log(
      `[AppModule] Configuring specific JSON parsing middleware with raw body capture for POST requests to path segment: ${pathForWebhookMiddleware} (Conceptual full path: ${conceptualFullPath})`,
    );

    consumer
      .apply(
        express.json({
          limit: "50mb",
          verify: (
            req: RequestWithRawBody,
            _res: ExpressResponse,
            buf: Buffer,
            _encoding: string,
          ): void => {
            this.logger.log(
              `[AppModule - express.json - verify] Called for request to: ${req.originalUrl}. Content-Type: ${req.headers["content-type"] || "N/A"}`,
            );

            if (buf && buf.length > 0) {
              req.rawBody = buf;
              this.logger.log(
                `[AppModule - express.json - verify] Raw body captured (length: ${buf.length}). Assigned to req.rawBody.`,
              );
            } else {
              this.logger.log(
                "[AppModule - express.json - verify] No buffer or empty buffer received in verify function.",
              );
            }
          },
        }),
      )
      .forRoutes({
        path: pathForWebhookMiddleware,
        method: RequestMethod.POST,
      });

    this.logger.log(
      `[AppModule] Route-specific middleware for path segment '${pathForWebhookMiddleware}' (POST) configured and applied.`,
    );
  }
}
