import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { ZodValidationPipe } from "nestjs-zod";
import { LoggerModule } from "../infrastructure/logging/logger.module";
import { PrismaModule } from "../infrastructure/prisma/prisma.module";
import { validationSchema } from "./config/validation.schema";
import { AllExceptionsFilter } from "./filters/all-exceptions.filter";
import { PrismaExceptionFilter } from "./filters/prisma-exception.filter";
import { ZodValidationExceptionFilter } from "./filters/zod-validation.filter";
import { GlobalAuthGuard } from "./guards/global-auth.guard";
import { RolesGuard } from "./guards/roles.guard";
import { TransformInterceptor } from "./interceptors/transform.interceptor";
import { BigIntSerializationInterceptor } from "./interceptors/bigint-serialization.interceptor";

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
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_FILTER,
      useClass: PrismaExceptionFilter,
    },
    {
      provide: APP_FILTER,
      useClass: ZodValidationExceptionFilter,
    },
    {
      provide: APP_PIPE,
      useClass: ZodValidationPipe,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
    // {
    //   provide: APP_INTERCEPTOR,
    //   useClass: BigIntSerializationInterceptor,
    // },
    {
      provide: APP_GUARD,
      useClass: GlobalAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
  exports: [PrismaModule],
})
export class CoreModule {}
