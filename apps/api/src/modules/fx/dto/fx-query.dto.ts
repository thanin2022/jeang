import { IsDateString, IsOptional } from 'class-validator';

export class FxQueryDto {
  @IsOptional()
  @IsDateString({ strict: true })
  date?: string;
}
