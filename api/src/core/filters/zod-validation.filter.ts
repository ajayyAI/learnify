import { ErrorCode, ValidationError } from '@/core/types';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { ZodValidationException } from 'nestjs-zod';

import { AppConfigService } from '../config/config.service';
import { ErrorResponseBuilder } from '../utils/error-response.utils';

// Regex patterns for error message formatting
const MIN_LENGTH_PATTERN = /String must contain at least (\d+) character\(s\)/;
const MAX_LENGTH_PATTERN = /String must contain at most (\d+) character\(s\)/;
const MIN_NUMBER_PATTERN = /Number must be greater than or equal to (\d+)/;
const MAX_NUMBER_PATTERN = /Number must be less than or equal to (\d+)/;
const GREATER_THAN_PATTERN = /Number must be greater than (\d+)/;
const LESS_THAN_PATTERN = /Number must be less than (\d+)/;
const EXPECTED_STRING_PATTERN = /Expected string, received (\w+)/;
const EXPECTED_NUMBER_PATTERN = /Expected number, received (\w+)/;
const EXPECTED_BOOLEAN_PATTERN = /Expected boolean, received (\w+)/;
const EXPECTED_ARRAY_PATTERN = /Expected array, received (\w+)/;
const EXPECTED_OBJECT_PATTERN = /Expected object, received (\w+)/;
const INVALID_ENUM_PATTERN = /Invalid enum value\./;
const INVALID_INPUT_PATTERN = /Invalid input/;
const REQUIRED_PATTERN = /Required/;

@Catch(ZodValidationException)
export class ZodValidationExceptionFilter implements ExceptionFilter {
  private readonly errorResponseBuilder: ErrorResponseBuilder;

  constructor(
    @Inject(AppConfigService) private readonly configService: AppConfigService,
  ) {
    this.errorResponseBuilder = new ErrorResponseBuilder(configService);
  }

  catch(exception: ZodValidationException, host: ArgumentsHost): void {
    const isProduction = this.configService.isProd();
    const { validationErrors, message, details } = this.processZodError(
      exception,
      isProduction,
    );

    this.errorResponseBuilder.buildErrorResponse(
      exception,
      host,
      HttpStatus.BAD_REQUEST,
      ErrorCode.VALIDATION_ERROR,
      message,
      details,
      validationErrors,
    );
  }

  private processZodError(
    exception: ZodValidationException,
    isProduction: boolean,
  ): {
    validationErrors: ValidationError[];
    message: string;
    details?: string;
  } {
    // Extract the underlying ZodError from nestjs-zod ZodValidationException
    const zodError = exception.getZodError();

    const validationErrors: ValidationError[] = zodError.errors.map((err) => {
      const fieldPath = err.path.length > 0 ? err.path.join('.') : 'root';

      return {
        field: fieldPath,
        message: this.formatZodErrorMessage(err.message, fieldPath),
        code: err.code.toLowerCase(),
      };
    });

    // Create a more descriptive main message
    const message =
      validationErrors.length === 1
        ? `Invalid value for field '${validationErrors[0].field}': ${validationErrors[0].message}`
        : `${validationErrors.length} validation errors occurred`;

    // Create details for development
    const details = isProduction
      ? undefined
      : this.createDetailedErrorMessage(validationErrors);

    return { validationErrors, message, details };
  }

  private formatZodErrorMessage(message: string, _fieldPath: string): string {
    // Clean up Zod's default error messages to be more user-friendly
    let formattedMessage = message
      .replace(MIN_LENGTH_PATTERN, 'Must be at least $1 characters')
      .replace(MAX_LENGTH_PATTERN, 'Cannot exceed $1 characters')
      .replace(MIN_NUMBER_PATTERN, 'Must be at least $1')
      .replace(MAX_NUMBER_PATTERN, 'Cannot exceed $1')
      .replace(GREATER_THAN_PATTERN, 'Must be greater than $1')
      .replace(LESS_THAN_PATTERN, 'Must be less than $1')
      .replace(EXPECTED_STRING_PATTERN, 'Must be a valid text value')
      .replace(EXPECTED_NUMBER_PATTERN, 'Must be a valid number')
      .replace(EXPECTED_BOOLEAN_PATTERN, 'Must be true or false')
      .replace(EXPECTED_ARRAY_PATTERN, 'Must be a valid list')
      .replace(EXPECTED_OBJECT_PATTERN, 'Must be a valid object')
      .replace(INVALID_ENUM_PATTERN, 'Must be one of the allowed values')
      .replace(INVALID_INPUT_PATTERN, 'Invalid value')
      .replace(REQUIRED_PATTERN, 'This field is required')
      .trim();

    // If the message wasn't transformed, provide a more generic but helpful message
    if (formattedMessage === message && message.length > 100) {
      formattedMessage = 'Invalid value provided';
    }

    return formattedMessage;
  }

  private createDetailedErrorMessage(
    validationErrors: ValidationError[],
  ): string {
    if (validationErrors.length === 0) return 'Validation failed';

    const errorDetails = validationErrors
      .map((error) => `${error.field}: ${error.message} (${error.code})`)
      .join('; ');

    return `Validation failed for: ${errorDetails}`;
  }
}
