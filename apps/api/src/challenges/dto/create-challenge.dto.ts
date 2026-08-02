import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsArray,
  ValidateNested,
  MinLength,
  MaxLength,
  IsInt,
  Min,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DIFFICULTIES } from '@bug-hunt/contracts';
import type { Difficulty } from '@bug-hunt/contracts';

export class CreateOptionDto {
  @ApiProperty({ example: 'A', description: 'Option label (A, B, C, D)' })
  @IsString()
  @IsNotEmpty()
  label!: string;

  @ApiProperty({ example: 'const x = null;', description: 'Option code snippet' })
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty({ example: 'This is incorrect because...', description: 'Explanation for this option' })
  @IsString()
  @IsNotEmpty()
  explanation!: string;

  @ApiProperty({ example: false, description: 'Whether this is the correct option' })
  @IsBoolean()
  isCorrect!: boolean;

  @ApiProperty({ example: 1, description: 'Display order' })
  @IsInt()
  @Min(1)
  displayOrder!: number;
}

export class CreateCorrectedCodeDto {
  @ApiProperty({ example: 'const x = await fetchData();', description: 'The corrected code' })
  @IsString()
  @IsNotEmpty()
  correctedCode!: string;

  @ApiProperty({ example: 'Always await async calls', description: 'Key takeaway' })
  @IsString()
  @IsNotEmpty()
  takeaway!: string;
}

export class CreateChallengeDto {
  @ApiProperty({ example: 'missing-await-in-async-function', description: 'URL-friendly slug' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  slug!: string;

  @ApiProperty({ example: 'Missing Await in Async Function', description: 'Challenge title' })
  @IsString()
  @MinLength(5)
  @MaxLength(300)
  title!: string;

  @ApiPropertyOptional({ example: 'Find the missing await bug', description: 'Short summary' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  summary?: string;

  @ApiProperty({ example: 'javascript', description: 'Programming language' })
  @IsString()
  @IsNotEmpty()
  language!: string;

  @ApiProperty({ example: 'async function fetch() { ... }', description: 'Buggy code' })
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty({ example: 'What is wrong with this code?', description: 'Problem statement' })
  @IsString()
  @IsNotEmpty()
  problemStatement!: string;

  @ApiProperty({ enum: DIFFICULTIES, example: 'MEDIUM' })
  @IsEnum(DIFFICULTIES)
  difficulty!: Difficulty;

  @ApiPropertyOptional({ description: 'Category UUID' })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ description: 'Tag UUIDs', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tagIds?: string[];

  @ApiProperty({ type: [CreateOptionDto], description: 'Answer options (2-5)' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOptionDto)
  @MinLength(2)
  options!: CreateOptionDto[];

  @ApiProperty({ type: CreateCorrectedCodeDto })
  @ValidateNested()
  @Type(() => CreateCorrectedCodeDto)
  correctedCode!: CreateCorrectedCodeDto;
}
