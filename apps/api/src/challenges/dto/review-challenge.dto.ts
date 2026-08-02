import { IsString, IsOptional, IsEnum, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ReviewAction {
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
  REQUEST_CHANGES = 'REQUEST_CHANGES',
}

export class ReviewChallengeDto {
  @ApiProperty({ enum: ReviewAction, example: ReviewAction.APPROVE })
  @IsEnum(ReviewAction)
  action!: ReviewAction;

  @ApiPropertyOptional({ example: 'Looks great, approved!' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  feedback?: string;
}
