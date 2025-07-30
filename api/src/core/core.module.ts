import { ConfigModule } from '@/core/config/config.module';
import {
  AllExceptionsFilter,
  PrismaExceptionFilter,
  ZodValidationExceptionFilter,
} from '@/core/filters';
import { RolesGuard } from '@/core/guards';
import { ApiResponseInterceptor } from '@/core/interceptors';
import { auth } from '@/features/auth/auth';
import { EmailHelperModule } from '@/features/auth/email-helper';
import { EmailModule } from '@/infrastructure/email/email.module';
import { LoggerModule } from '@/infrastructure/logging/logger.module';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { AuthGuard, AuthModule } from '@thallesp/nestjs-better-auth';
import { ZodValidationPipe } from 'nestjs-zod';

@Module({
  imports: [
    ConfigModule,
    LoggerModule.forRoot(),
    PrismaModule,
    EmailModule,
    EmailHelperModule,
    AuthModule.forRoot(auth, {
      disableExceptionFilter: true,
      disableTrustedOriginsCors: false,
      disableBodyParser: true,
    }),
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
