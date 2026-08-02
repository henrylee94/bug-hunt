import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import type { Role } from '@bug-hunt/contracts';
import type { JwtUser } from '../../auth/strategies/jwt.strategy.js';

/**
 * Guard that requires the user to have the ADMIN role.
 * Use with @UseGuards(AdminGuard) on controller or route.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: JwtUser }>();
    const user = request.user;

    if (!user || user.role !== ('ADMIN' as Role)) {
      throw new ForbiddenException('Admin access required');
    }

    return true;
  }
}
