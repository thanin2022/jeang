import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

import { Type } from 'class-transformer';

export class PartnersQueryDto {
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
  @IsString()
  gl_group?: string;

  @IsOptional()
  @IsString()
  cf_category?: string;  // Activity-group drilldown: filter partners by category

  @IsOptional()
  @IsString()
  cf_group?: string;     // OPERATING | INVESTING | FINANCING (disambiguates shared category names)

  @IsOptional()
  @IsIn(['day', 'month', 'year'])
  granularity?: 'day' | 'month' | 'year';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
