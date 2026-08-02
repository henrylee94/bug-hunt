import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, tap } from 'rxjs';
import { AUDIT_ACTION_KEY } from './decorators/audit-action.decorator.js';
import { AuditService } from './audit.service.js';
import type { JwtUser } from '../auth/strategies/jwt.strategy.js';
import type { Request } from 'express';

/**
 * Interceptor that auto-logs mutation requests (POST, PATCH, DELETE) to the audit log.
 *
 * If a controller method is decorated with @AuditAction('custom.action'),
 * that action name is used. Otherwise, the action is derived from
 * HTTP method + route path.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly auditService: AuditService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const method = request.method;

    // Only intercept mutations
    if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) {
      return next.handle();
    }

    // Get action from decorator or derive from method + route
    const customAction = this.reflector.get<string>(
      AUDIT_ACTION_KEY,
      context.getHandler(),
    );

    const routePath = request.route?.path ?? request.path ?? 'unknown';
    const action = customAction ?? `${method.toLowerCase()}.${routePath}`;

    // Extract resource info from route params
    const params = request.params as Record<string, string>;
    const resourceId = Object.values(params)[0] ?? null;

    // Derive entity type from route path segments
    const pathSegments = routePath.split('/').filter(Boolean);
    const entityType = pathSegments[0] ?? 'unknown';

    const user = request.user as JwtUser | undefined;
    const ip =
      (request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ??
      request.ip ??
      null;
    const userAgent = (request.headers['user-agent'] as string) ?? null;

    return next.handle().pipe(
      tap(() => {
        // Fire-and-forget audit log (non-blocking)
        this.auditService
          .logAction({
            actorId: user?.id ?? null,
            action,
            entityType,
            entityId: resourceId,
            before: null,
            after: null,
            ipAddress: ip,
            userAgent,
          })
          .catch(() => {
            // Silently swallow — audit logging must not break the request
          });
      }),
    );
  }
}
