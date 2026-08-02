import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface WrappedResponse<T> {
  data: T;
  meta?: Record<string, unknown>;
}

@Injectable()
export class TransformResponseInterceptor<T>
  implements NestInterceptor<T, WrappedResponse<T>>
{
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<WrappedResponse<T>> {
    return next.handle().pipe(
      map((data) => {
        // If the response already has a { data, meta } shape, pass through
        if (
          data &&
          typeof data === 'object' &&
          'data' in data &&
          'meta' in data
        ) {
          return data as WrappedResponse<T>;
        }

        // If the response has a { data } shape (no meta), pass through
        if (data && typeof data === 'object' && 'data' in data && !('meta' in data)) {
          return { data: (data as { data: T }).data };
        }

        // Wrap in { data }
        return { data };
      }),
    );
  }
}
