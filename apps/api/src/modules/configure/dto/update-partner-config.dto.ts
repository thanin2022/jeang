import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UpdatePartnerConfigDto {
  @IsOptional()
  @IsString()
  partner_name?: string;

  @IsOptional()
  @IsInt()
  @Min(0)   // 0 = EOM
  @Max(31)
  @Type(() => Number)
  billing_day?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(360)
  @Type(() => Number)
  payment_term_days?: number;

  @IsOptional()
  @IsIn(['domestic', 'fob', 'cif', 'lc', 'tt'])
  trade_type?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  transit_days?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  down_payment_pct?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  usance_days?: number;

  @IsOptional()
  @IsBoolean()
  round_to_eom?: boolean;

  @IsOptional()
  @IsString()
  incoterm?: string | null;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  notes?: string | null;
}
