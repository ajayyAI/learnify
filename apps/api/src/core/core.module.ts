import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { ZodValidationPipe } from "nestjs-zod";
import { AuthModule } from "../features/auth/auth.module";
import { LoggerModule } from "../infrastructure/logging/logger.module";
import { PrismaModule } from "../infrastructure/prisma/prisma.module";
import { ConfigModule } from "./config/config.module";
import {
  AllExceptionsFilter,
  PrismaExceptionFilter,
  ZodValidationExceptionFilter,
} from "./filters";
import { AuthGuard, RolesGuard } from "./guards";
import { ApiResponseInterceptor } from "./interceptors";

@Module({
  imports: [ConfigModule, LoggerModule, PrismaModule, AuthModule],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_FILTER,
      useClass: ZodValidationExceptionFilter,
    },
    {
      provide: APP_FILTER,
      useClass: PrismaExceptionFilter,
    },
    {
      provide: APP_PIPE,
      useClass: ZodValidationPipe,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ApiResponseInterceptor,
    },
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
  exports: [PrismaModule],
})
export class CoreModule {}
