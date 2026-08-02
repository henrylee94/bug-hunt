import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { AttemptsService } from '../attempts.service.js';
import type { JwtUser } from '../../auth/strategies/jwt.strategy.js';
import type { Request } from 'express';

/**
 * Guard: only the attempt owner can view or submit their attempt.
 * Must be used on routes with :attemptId param.
 */
@Injectable()
export class AttemptOwnerGuard implements CanActivate {
  constructor(private readonly attemptsService: AttemptsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user: JwtUser }>();
    const user = request.user;
    const attemptId = Array.isArray(request.params['attemptId'])
      ? request.params['attemptId'][0]
      : request.params['attemptId'];

    if (!attemptId) {
      throw new ForbiddenException('Attempt ID required');
    }

    const attempt = await this.attemptsService.findById(attemptId);
    if (!attempt) {
      throw new ForbiddenException('Attempt not found');
    }

    // ADMIN can view any attempt
    if (user.role === 'ADMIN') {
      return true;
    }

    // Only the attempt owner can access
    if (attempt.userId !== user.id) {
      throw new ForbiddenException('You can only access your own attempts');
    }

    return true;
  }
}
