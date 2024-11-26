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
  PrismaClientValidationError,
} from "@prisma/client/runtime/library";
import { PinoLogger } from "nestjs-pino";

@Catch(
  PrismaClientKnownRequestError,
  PrismaClientValidationError,
  PrismaClientInitializationError,
)
export class PrismaExceptionFilter implements ExceptionFilter {
  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(PrismaExceptionFilter.name);
  }

  catch(
    exception:
      | PrismaClientKnownRequestError
      | PrismaClientValidationError
      | PrismaClientInitializationError,
    host: ArgumentsHost,
  ): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = "Database error occurred";

    if (exception instanceof PrismaClientKnownRequestError) {
      switch (exception.code) {
        case "P2002": {
          status = HttpStatus.CONFLICT;
          message = "Unique constraint violation";
          break;
        }
        case "P2025": {
          status = HttpStatus.NOT_FOUND;
          message = "Record not found";
          break;
        }
        case "P2003": {
          status = HttpStatus.BAD_REQUEST;
          message = "Foreign key constraint violation";
          break;
        }
        default: {
          status = HttpStatus.BAD_REQUEST;
          message = "Database constraint violation";
          break;
        }
      }
    } else if (exception instanceof PrismaClientValidationError) {
      status = HttpStatus.BAD_REQUEST;
      message = "Invalid data provided";
    } else if (exception instanceof PrismaClientInitializationError) {
      status = HttpStatus.SERVICE_UNAVAILABLE;
      message = "Database connection error";
    }

    const responseBody = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: httpAdapter.getRequestUrl(request),
      message,
    };

    this.logger.error({
      exception: exception instanceof Error ? exception.stack : exception,
      ...responseBody,
    });

    httpAdapter.reply(ctx.getResponse(), responseBody, status);
  }
}
