import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { Logger } from '@bug-hunt/observability';

const logger = new Logger('all-exceptions');

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // If it's an HttpException, let the HttpExceptionFilter handle it
    if (exception instanceof HttpException) {
      throw exception;
    }

    const message =
      exception instanceof Error ? exception.message : 'Internal server error';

    logger.error('Unhandled exception', {
      path: request.url,
      method: request.method,
      message,
    }, exception instanceof Error ? exception : undefined);

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: {
        code: 'INTERNAL_ERROR',
        message:
          process.env['NODE_ENV'] === 'production'
            ? 'An unexpected error occurred'
            : message,
      },
    });
  }
}
