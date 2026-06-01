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

export class DocumentsQueryDto {
  @IsOptional()
  @IsDateString({ strict: true })
  from?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  to?: string;

  @IsOptional()
  @IsString()
  gl_group?: string;

  @IsOptional()
  @IsString()
  gl_account?: string;

  @IsOptional()
  @IsString()
  partner_no?: string;

  @IsOptional()
  @IsString()
  cf_category?: string;

  @IsOptional()
  @IsString()
  cf_group?: string;  // activity group: OPERATING | INVESTING | FINANCING (matrix drilldown)

  @IsOptional()
  @IsIn(['actual', 'forecast'])
  type?: 'actual' | 'forecast';

  @IsOptional()
  @IsString()
  scenario?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number;
}
