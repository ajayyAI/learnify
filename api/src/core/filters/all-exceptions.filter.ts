import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Inject,
  UnauthorizedException,
} from '@nestjs/common';

import { ErrorCode } from '@/core/types';
import { AppConfigService } from '../config/config.service';
import {
  isBetterAuthError,
  mapBetterAuthError,
} from '../utils/better-auth-error.utils';
import { ErrorResponseBuilder } from '../utils/error-response.utils';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly errorResponseBuilder: ErrorResponseBuilder;

  constructor(
    @Inject(AppConfigService) private readonly configService: AppConfigService,
  ) {
    this.errorResponseBuilder = new ErrorResponseBuilder(configService);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const isProduction = this.configService.isProd();
    const { statusCode, errorCode, message, details } = this.processException(
      exception,
      isProduction,
    );

    this.errorResponseBuilder.buildErrorResponse(
      exception,
      host,
      statusCode,
      errorCode,
      message,
      details,
    );
  }

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  private processException(
    exception: unknown,
    isProduction: boolean,
  ): {
    statusCode: number;
    errorCode: ErrorCode;
    message: string;
    details?: string;
  } {
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorCode = ErrorCode.INTERNAL_ERROR;
    let message = 'Internal server error';
    let details: string | undefined;

    // Handle Better Auth errors first
    if (isBetterAuthError(exception)) {
      const authErrorMapping = mapBetterAuthError(exception);
      return {
        statusCode: authErrorMapping.statusCode,
        errorCode: authErrorMapping.errorCode,
        message: authErrorMapping.message,
        details: isProduction ? undefined : JSON.stringify(exception),
      };
    }

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      errorCode = this.mapStatusToErrorCode(statusCode);

      const response = exception.getResponse();
      if (typeof response === 'string') {
        message = isProduction
          ? this.getSafeErrorMessage(statusCode)
          : response;
      } else if (typeof response === 'object') {
        // biome-ignore lint/suspicious/noExplicitAny: <explanation>
        const responseObj = response as any;
        message = isProduction
          ? this.getSafeErrorMessage(statusCode)
          : responseObj.message || responseObj.error;
        details = isProduction ? undefined : responseObj.message;
      }

      // Special handling for UnauthorizedException
      if (exception instanceof UnauthorizedException) {
        message = isProduction
          ? 'Authentication required. Please sign in to access this resource.'
          : message;
      }
    } else if (exception instanceof Error) {
      // Handle authentication errors from Better Auth or other sources
      if (
        exception.message === 'Unauthorized' ||
        exception.message.toLowerCase().includes('unauthorized')
      ) {
        statusCode = HttpStatus.UNAUTHORIZED;
        errorCode = ErrorCode.UNAUTHORIZED;
        message = isProduction
          ? 'Authentication required. Please sign in to access this resource.'
          : exception.message;
      } else if (
        exception.message.toLowerCase().includes('forbidden') ||
        exception.message.toLowerCase().includes('access denied')
      ) {
        statusCode = HttpStatus.FORBIDDEN;
        errorCode = ErrorCode.FORBIDDEN;
        message = isProduction
          ? 'Access denied. You do not have permission to access this resource.'
          : exception.message;
      } else {
        message = isProduction ? 'Internal server error' : exception.message;
      }
      details = isProduction ? undefined : exception.message;
    }

    return { statusCode, errorCode, message, details };
  }

  private mapStatusToErrorCode(status: number): ErrorCode {
    const statusToErrorCodeMap: Record<number, ErrorCode> = {
      400: ErrorCode.VALIDATION_ERROR,
      401: ErrorCode.UNAUTHORIZED,
      403: ErrorCode.FORBIDDEN,
      404: ErrorCode.NOT_FOUND,
      409: ErrorCode.CONFLICT,
      422: ErrorCode.VALIDATION_ERROR,
      429: ErrorCode.TOO_MANY_REQUESTS,
      500: ErrorCode.INTERNAL_ERROR,
      502: ErrorCode.EXTERNAL_SERVICE_ERROR,
      503: ErrorCode.SERVICE_UNAVAILABLE,
    };

    return statusToErrorCodeMap[status] || ErrorCode.INTERNAL_ERROR;
  }

  private getSafeErrorMessage(status: number): string {
    const safeMessages: Record<number, string> = {
      400: 'Bad Request',
      401: 'Unauthorized',
      403: 'Forbidden',
      404: 'Not Found',
      409: 'Conflict',
      422: 'Unprocessable Entity',
      429: 'Too Many Requests',
      500: 'Internal Server Error',
      502: 'Bad Gateway',
      503: 'Service Unavailable',
    };

    return safeMessages[status] || 'Error';
  }
}
