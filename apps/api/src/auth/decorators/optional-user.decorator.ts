import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { JwtUser } from '../strategies/jwt.strategy.js';

/**
 * Like @CurrentUser() but returns null instead of throwing
 * when no JWT is present. Use on endpoints that support both
 * authenticated and unauthenticated access.
 */
export const OptionalUser = createParamDecorator(
  (data: keyof JwtUser | undefined, ctx: ExecutionContext): JwtUser | JwtUser[keyof JwtUser] | null => {
    const request = ctx.switchToHttp().getRequest<{ user?: JwtUser }>();
    const user = request.user;

    if (!user) return null;
    return data ? user[data] : user;
  },
);
