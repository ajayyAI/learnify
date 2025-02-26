import { Global, Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_PIPE } from "@nestjs/core";
import { ZodValidationPipe } from "nestjs-zod";
import { LoggerModule } from "../infrastructure/logging/logger.module";
import { PrismaModule } from "../infrastructure/prisma/prisma.module";
import { AppConfigService } from "./config/config.service";
import { validationSchema } from "./config/validation.schema";

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config) => validationSchema.parse(config),
    }),
    LoggerModule,
    PrismaModule,
  ],
  providers: [
    AppConfigService,
    {
      provide: APP_PIPE,
      useClass: ZodValidationPipe,
    },
  ],
  exports: [AppConfigService, PrismaModule],
})
export class CoreModule {}
