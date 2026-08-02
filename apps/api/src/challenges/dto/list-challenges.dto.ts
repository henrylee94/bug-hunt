import {
  IsOptional,
  IsEnum,
  IsInt,
  IsString,
  Min,
  Max,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { CHALLENGE_STATES, DIFFICULTIES } from '@bug-hunt/contracts';
import type { ChallengeState, Difficulty } from '@bug-hunt/contracts';

export class ListChallengesDto {
  @ApiPropertyOptional({ enum: CHALLENGE_STATES })
  @IsOptional()
  @IsEnum(CHALLENGE_STATES)
  state?: ChallengeState;

  @ApiPropertyOptional({ enum: DIFFICULTIES })
  @IsOptional()
  @IsEnum(DIFFICULTIES)
  difficulty?: Difficulty;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}
