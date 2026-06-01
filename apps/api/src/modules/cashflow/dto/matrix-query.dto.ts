import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';

export class MatrixQueryDto {
  @IsOptional()
  @IsDateString({ strict: true })
  from?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  to?: string;

  @IsOptional()
  @IsString()
  scenario?: string;

  @IsOptional()
  @IsEnum(['day', 'month', 'year'])
  granularity?: 'day' | 'month' | 'year';
}
