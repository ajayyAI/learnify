import { ErrorCode, ValidationError } from '@/core/types';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { AppConfigService } from '../config/config.service';
import { ErrorResponseBuilder } from '../utils/error-response.utils';

type PrismaError =
  | Prisma.PrismaClientKnownRequestError
  | Prisma.PrismaClientUnknownRequestError
  | Prisma.PrismaClientValidationError;

@Catch(
  Prisma.PrismaClientKnownRequestError,
  Prisma.PrismaClientUnknownRequestError,
  Prisma.PrismaClientValidationError,
)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly errorResponseBuilder: ErrorResponseBuilder;

  constructor(
    @Inject(AppConfigService) private readonly configService: AppConfigService,
  ) {
    this.errorResponseBuilder = new ErrorResponseBuilder(configService);
  }

  catch(exception: PrismaError, host: ArgumentsHost): void {
    const isProduction = this.configService.isProd();
    const { statusCode, errorCode, message, details, validationErrors } =
      this.processPrismaError(exception, isProduction);

    this.errorResponseBuilder.buildErrorResponse(
      exception,
      host,
      statusCode,
      errorCode,
      message,
      details,
      validationErrors,
    );
  }

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  private processPrismaError(
    exception: PrismaError,
    isProduction: boolean,
  ): {
    statusCode: number;
    errorCode: ErrorCode;
    message: string;
    details?: string;
    validationErrors?: ValidationError[];
  } {
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorCode = ErrorCode.INTERNAL_ERROR;
    let message = 'Database error';
    let details: string | undefined;
    let validationErrors: ValidationError[] | undefined;

    // Handle validation errors
    if (exception instanceof Prisma.PrismaClientValidationError) {
      statusCode = HttpStatus.BAD_REQUEST;
      errorCode = ErrorCode.VALIDATION_ERROR;
      message = 'Invalid request data';
      if (!isProduction) {
        details = exception.message;
      }
      return { statusCode, errorCode, message, details };
    }

    // Handle unknown request errors
    if (exception instanceof Prisma.PrismaClientUnknownRequestError) {
      statusCode = HttpStatus.BAD_REQUEST;
      errorCode = ErrorCode.INVALID_REQUEST;
      message = 'Invalid database request';
      if (!isProduction) {
        details = exception.message;
      }
      return { statusCode, errorCode, message, details };
    }

    // Handle known request errors - only common cases
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002': {
          // Unique constraint violation
          statusCode = HttpStatus.CONFLICT;
          errorCode = ErrorCode.CONFLICT;
          const target = exception.meta?.target as string[] | undefined;
          const field = target ? target.join(', ') : 'field';
          message = `A record with this ${field} already exists`;

          if (target) {
            validationErrors = target.map((field) => ({
              field,
              message: 'Value must be unique',
              code: 'unique_constraint',
            }));
          }
          break;
        }
        case 'P2003': {
          // Foreign key constraint violation
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.INVALID_REQUEST;
          message = 'Related record not found';
          break;
        }
        case 'P2025': {
          // Record not found
          statusCode = HttpStatus.NOT_FOUND;
          errorCode = ErrorCode.NOT_FOUND;
          message = 'Record not found';
          break;
        }
        default:
          // Generic database error for other cases
          if (!isProduction) {
            details = `${exception.code}: ${exception.message}`;
          }
      }
    }

    return { statusCode, errorCode, message, details, validationErrors };
  }
}
