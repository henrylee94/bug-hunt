import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response, Request } from 'express';
import type { ErrorCode } from '@bug-hunt/contracts';
import { Logger } from '@bug-hunt/observability';

const logger = new Logger('http-exception');

const STATUS_TO_ERROR_CODE: Record<number, ErrorCode> = {
  [HttpStatus.BAD_REQUEST]: 'VALIDATION_ERROR',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.TOO_MANY_REQUESTS]: 'RATE_LIMITED',
};

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    const errorCode =
      STATUS_TO_ERROR_CODE[status] ?? 'INTERNAL_ERROR';

    const message =
      typeof exceptionResponse === 'string'
        ? exceptionResponse
        : (exceptionResponse as Record<string, unknown>)['message'] ??
          exception.message;

    const details =
      typeof exceptionResponse === 'object' &&
      'message' in (exceptionResponse as Record<string, unknown>) &&
      Array.isArray((exceptionResponse as Record<string, unknown>)['message'])
        ? { validation: (exceptionResponse as Record<string, unknown>)['message'] as string[] }
        : undefined;

    const errorBody = {
      error: {
        code: errorCode,
        message: Array.isArray(message) ? message[0] : message,
        ...(details ? { details } : {}),
      },
    };

    if (status >= 500) {
      logger.error('Unhandled HTTP exception', {
        status,
        path: request.url,
        method: request.method,
      }, exception);
    }

    response.status(status).json(errorBody);
  }
}
