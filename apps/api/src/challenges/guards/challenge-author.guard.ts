import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { ChallengesService } from '../challenges.service.js';
import type { JwtUser } from '../../auth/strategies/jwt.strategy.js';
import type { Request } from 'express';

/**
 * Guard: only the challenge author (or ADMIN) can edit a DRAFT challenge.
 * Must be used on routes with :id param.
 */
@Injectable()
export class ChallengeAuthorGuard implements CanActivate {
  constructor(private readonly challengesService: ChallengesService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user: JwtUser }>();
    const user = request.user;
    const challengeId = Array.isArray(request.params['id'])
      ? request.params['id'][0]
      : request.params['id'];

    if (!challengeId) {
      throw new ForbiddenException('Challenge ID required');
    }

    const challenge = await this.challengesService.findById(challengeId);
    if (!challenge) {
      throw new ForbiddenException('Challenge not found');
    }

    // ADMIN can edit any challenge
    if (user.role === 'ADMIN') {
      return true;
    }

    // EDITOR can only edit own drafts
    if (challenge.authorId !== user.id) {
      throw new ForbiddenException('You can only edit your own challenges');
    }

    if (challenge.state !== 'DRAFT') {
      throw new ForbiddenException('You can only edit draft challenges');
    }

    return true;
  }
}
