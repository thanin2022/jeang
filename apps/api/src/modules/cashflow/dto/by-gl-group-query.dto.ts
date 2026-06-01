import { IsDateString, IsIn, IsOptional, IsString } from 'class-validator';

export class ByGlGroupQueryDto {
  @IsOptional()
  @IsDateString({ strict: true })
  from?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  to?: string;

  @IsOptional()
  @IsIn(['actual', 'forecast'])
  type?: 'actual' | 'forecast';

  @IsOptional()
  @IsString()
  scenario?: string;

  @IsOptional()
  @IsIn(['day', 'month', 'year'])
  granularity?: 'day' | 'month' | 'year';
}
