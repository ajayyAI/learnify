import { ErrorCode, ValidationError } from '@/core/types';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { ZodValidationException } from 'nestjs-zod';
import { ZodError } from 'zod';

import { AppConfigService } from '../config/config.service';
import { ErrorResponseBuilder } from '../utils/error-response.utils';

@Catch(ZodValidationException, ZodError)
export class ZodValidationExceptionFilter implements ExceptionFilter {
  private readonly errorResponseBuilder: ErrorResponseBuilder;

  constructor(
    @Inject(AppConfigService) private readonly configService: AppConfigService,
  ) {
    this.errorResponseBuilder = new ErrorResponseBuilder(configService);
  }

  catch(
    exception: ZodValidationException | ZodError,
    host: ArgumentsHost,
  ): void {
    const isProduction = this.configService.isProd();
    const { validationErrors, details } = this.processZodError(
      exception,
      isProduction,
    );

    this.errorResponseBuilder.buildErrorResponse(
      exception,
      host,
      HttpStatus.BAD_REQUEST,
      ErrorCode.VALIDATION_ERROR,
      'The provided data is invalid',
      details,
      validationErrors,
    );
  }

  private processZodError(
    exception: ZodValidationException | ZodError,
    isProduction: boolean,
  ): {
    validationErrors: ValidationError[];
    details?: string;
  } {
    const zodError =
      exception instanceof ZodValidationException
        ? exception.getZodError()
        : exception;

    const validationErrors: ValidationError[] = zodError.errors.map((err) => {
      const fieldPath = err.path.length > 0 ? err.path.join('.') : 'unknown';
      return {
        field: fieldPath,
        message: this.formatZodErrorMessage(err.message),
        code: err.code.toLowerCase(),
      };
    });

    const details = isProduction
      ? undefined
      : zodError.format()._errors?.join(', ') || 'Validation failed';

    return { validationErrors, details };
  }

  private formatZodErrorMessage(message: string): string {
    return message
      .replace(/String/g, 'Value')
      .replace(/Number/g, 'Value')
      .replace(/must be/g, 'should be')
      .replace(/Invalid/g, 'Invalid value')
      .trim();
  }
}
