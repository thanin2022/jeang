import { IsOptional, IsString } from 'class-validator';

export class WaterfallQueryDto {
  @IsOptional()
  @IsString()
  scenario?: string;
}
