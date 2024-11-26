import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import {
  PrismaClientInitializationError,
  PrismaClientKnownRequestError,
  PrismaClientRustPanicError,
  PrismaClientValidationError,
} from "@prisma/client/runtime/library";
import { PinoLogger } from "nestjs-pino";

type PrismaError =
  | PrismaClientKnownRequestError
  | PrismaClientValidationError
  | PrismaClientInitializationError
  | PrismaClientRustPanicError;

@Catch(
  PrismaClientKnownRequestError,
  PrismaClientValidationError,
  PrismaClientInitializationError,
  PrismaClientRustPanicError,
)
export class PrismaExceptionFilter implements ExceptionFilter {
  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(PrismaExceptionFilter.name);
  }

  catch(exception: PrismaError, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = "Database error occurred";
    let code = "DATABASE_ERROR";

    if (exception instanceof PrismaClientKnownRequestError) {
      const result = this.handleKnownRequestError(exception);
      status = result.status;
      message = result.message;
      code = result.code;
    } else if (exception instanceof PrismaClientValidationError) {
      status = HttpStatus.BAD_REQUEST;
      message = "Invalid data provided";
      code = "VALIDATION_ERROR";
    } else if (exception instanceof PrismaClientInitializationError) {
      status = HttpStatus.SERVICE_UNAVAILABLE;
      message = "Database connection error";
      code = "DB_INIT_ERROR";
    } else if (exception instanceof PrismaClientRustPanicError) {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = "Critical database error";
      code = "CRITICAL_ERROR";
    }

    const responseBody = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: httpAdapter.getRequestUrl(request),
      message,
      code,
    };

    // Log the error with context
    this.logger.error({
      exception: exception instanceof Error ? exception.stack : exception,
      ...responseBody,
      requestMethod: request.method,
      requestBody: request.body,
    });

    response.status(status).json(responseBody);
  }

  private handleKnownRequestError(error: PrismaClientKnownRequestError): {
    status: HttpStatus;
    message: string;
    code: string;
  } {
    switch (error.code) {
      case "P2002": {
        return {
          status: HttpStatus.CONFLICT,
          message: `A unique constraint would be violated on ${error.meta?.target}`,
          code: "UNIQUE_CONSTRAINT_VIOLATION",
        };
      }
      case "P2025": {
        return {
          status: HttpStatus.NOT_FOUND,
          message: "Record not found",
          code: "RECORD_NOT_FOUND",
        };
      }
      case "P2003": {
        return {
          status: HttpStatus.CONFLICT,
          message: "Foreign key constraint failed",
          code: "FOREIGN_KEY_VIOLATION",
        };
      }
      case "P2014": {
        return {
          status: HttpStatus.CONFLICT,
          message:
            "The change you are trying to make would violate the required relation",
          code: "REQUIRED_RELATION_VIOLATION",
        };
      }
      case "P2021": {
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          message: "The table does not exist in the current database",
          code: "TABLE_NOT_FOUND",
        };
      }
      default:
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          message: "Database error occurred",
          code: "DATABASE_ERROR",
        };
    }
  }
}
