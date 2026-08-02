import { ApiProperty } from '@nestjs/swagger';

export class AdminStatsDto {
  @ApiProperty({ description: 'Total registered users' })
  totalUsers!: number;

  @ApiProperty({ description: 'Total challenges created' })
  totalChallenges!: number;

  @ApiProperty({ description: 'Total published challenges' })
  publishedChallenges!: number;

  @ApiProperty({ description: 'Total attempts submitted' })
  totalAttempts!: number;

  @ApiProperty({ description: 'Total correct attempts' })
  correctAttempts!: number;

  @ApiProperty({ description: 'Active users (with attempt in last 7 days)' })
  activeUsersLast7Days!: number;

  @ApiProperty({ description: 'Open reports count' })
  openReports!: number;

  @ApiProperty({ description: 'Total audit log entries' })
  auditLogEntries!: number;
}
