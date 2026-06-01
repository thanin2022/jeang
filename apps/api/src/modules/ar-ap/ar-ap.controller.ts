import { Controller, Get, Query } from '@nestjs/common';
import { ArApService } from './ar-ap.service';
import { AgingQueryDto } from './dto/aging-query.dto';
import { ApiResponse, AgingResponse, CccMetrics } from '@cashflow/shared-types';
import { toBkkDateString } from '../../common/util/date';

@Controller('ar-ap')
export class ArApController {
  constructor(private readonly arApService: ArApService) {}

  // GET /api/v1/ar-ap/aging?type=ar|ap
  @Get('aging')
  async getAging(
    @Query() query: AgingQueryDto,
  ): Promise<ApiResponse<AgingResponse>> {
    const data = await this.arApService.getAging(query.type);
    return {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
      },
    };
  }

  // GET /api/v1/ar-ap/ccc
  @Get('ccc')
  async getCcc(): Promise<ApiResponse<CccMetrics>> {
    const data = await this.arApService.getCcc();
    return {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
      },
    };
  }
}
