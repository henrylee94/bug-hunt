import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  ValidateNested,
  MinLength,
  MaxLength,
  IsInt,
  Min,
  IsBoolean,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { DIFFICULTIES } from '@bug-hunt/contracts';
import type { Difficulty } from '@bug-hunt/contracts';

export class UpdateOptionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  id?: string; // existing option id for update, omit for new

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  label!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  explanation!: string;

  @ApiPropertyOptional()
  @IsBoolean()
  isCorrect!: boolean;

  @ApiPropertyOptional()
  @IsInt()
  @Min(1)
  displayOrder!: number;
}

export class UpdateCorrectedCodeDto {
  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  correctedCode!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  takeaway!: string;
}

export class UpdateChallengeDto {
  @ApiPropertyOptional({ minLength: 3, maxLength: 200 })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  slug?: string;

  @ApiPropertyOptional({ minLength: 5, maxLength: 300 })
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(300)
  title?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  summary?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  problemStatement?: string;

  @ApiPropertyOptional({ enum: DIFFICULTIES })
  @IsOptional()
  @IsEnum(DIFFICULTIES)
  difficulty?: Difficulty;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tagIds?: string[];

  @ApiPropertyOptional({ type: [UpdateOptionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateOptionDto)
  options?: UpdateOptionDto[];

  @ApiPropertyOptional({ type: UpdateCorrectedCodeDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => UpdateCorrectedCodeDto)
  correctedCode?: UpdateCorrectedCodeDto;
}
