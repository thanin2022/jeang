import { IsEnum } from 'class-validator';

export class AgingQueryDto {
  @IsEnum(['ar', 'ap'], { message: 'type must be ar or ap' })
  type!: 'ar' | 'ap';
}
