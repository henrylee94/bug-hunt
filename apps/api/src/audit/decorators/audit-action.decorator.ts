import { SetMetadata } from '@nestjs/common';

export const AUDIT_ACTION_KEY = 'audit_action';

/**
 * Custom decorator to set audit action name on controller methods.
 * Used by AuditInterceptor to determine the action logged.
 *
 * @example
 *   @AuditAction('challenge.publish')
 *   async publishChallenge(...) { ... }
 */
export const AuditAction = (action: string) =>
  SetMetadata(AUDIT_ACTION_KEY, action);
