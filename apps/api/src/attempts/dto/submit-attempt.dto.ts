import { IsUUID, IsNotEmpty, IsInt, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SubmitAttemptDto {
  @ApiProperty({
    description: 'The UUID of the selected option',
    example: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
  })
  @IsUUID()
  @IsNotEmpty()
  selectedOptionId!: string;

  @ApiProperty({
    description: 'Time taken to answer in seconds',
    example: 45,
    minimum: 0,
    maximum: 3600,
  })
  @IsInt()
  @Min(0)
  @Max(3600)
  timeTaken!: number;
}
