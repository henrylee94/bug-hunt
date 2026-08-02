import { IsOptional, IsInt, Min, Max, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import type { LeaderboardPeriod } from '@bug-hunt/contracts';

export class LeaderboardQueryDto {
  @ApiPropertyOptional({
    description: 'Leaderboard period',
    enum: ['weekly', 'all-time'],
    default: 'all-time',
  })
  @IsOptional()
  @IsIn(['weekly', 'all-time'])
  period?: LeaderboardPeriod = 'all-time';

  @ApiPropertyOptional({
    description: 'Number of entries to return',
    default: 50,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 50;

  @ApiPropertyOptional({
    description: 'Offset for pagination',
    default: 0,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  offset?: number = 0;
}
