import { IsDateString, IsOptional, IsString } from 'class-validator';

export class PipelineQueryDto {
  @IsOptional()
  @IsDateString({ strict: true })
  from?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  to?: string;

  @IsOptional()
  @IsString()
  scenario?: string;
}
