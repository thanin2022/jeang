import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsDateString,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateOverrideDto {
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  source_cf_id?: number;

  @IsOptional()
  @IsString()
  source_doc_no?: string;

  @IsOptional()
  @IsString()
  partner_no?: string;

  @IsOptional()
  @IsString()
  partner_name?: string;

  @IsOptional()
  @IsString()
  cf_group?: string;

  @IsOptional()
  @IsString()
  cf_category?: string;

  @IsOptional()
  @IsString()
  scenario_code?: string;

  @IsIn(['date', 'amount', 'both', 'cancel'])
  override_type!: 'date' | 'amount' | 'both' | 'cancel';

  @IsOptional()
  @IsDateString({ strict: true })
  original_date?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  new_date?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  original_amount?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  new_amount?: number;

  @IsString()
  @MinLength(3)
  reason!: string;

  @IsOptional()
  @IsString()
  created_by?: string;
}
