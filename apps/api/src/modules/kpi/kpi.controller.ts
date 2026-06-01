import { Controller, Get } from '@nestjs/common';
import { KpiService } from './kpi.service';
import { ApiResponse, KpiStrip } from '@cashflow/shared-types';

@Controller('kpi')
export class KpiController {
  constructor(private readonly kpiService: KpiService) {}

  // GET /api/v1/kpi/strip
  @Get('strip')
  async getStrip(): Promise<ApiResponse<KpiStrip>> {
    const data = await this.kpiService.getStrip();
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
