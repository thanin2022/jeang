import { Controller, Get, Query } from '@nestjs/common';
import { FxService } from './fx.service';
import { FxQueryDto } from './dto/fx-query.dto';
import { ApiResponse, FxRates } from '@cashflow/shared-types';
import { toBkkDateString } from '../../common/util/date';

@Controller('fx')
export class FxController {
  constructor(private readonly fxService: FxService) {}

  // GET /api/v1/fx/rates?date=YYYY-MM-DD
  @Get('rates')
  async getRates(@Query() query: FxQueryDto): Promise<ApiResponse<FxRates>> {
    const date = query.date ?? toBkkDateString(new Date());
    const data = await this.fxService.getRates(date);
    return {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
      },
    };
  }

  // GET /api/v1/fx/latest
  @Get('latest')
  async getLatest(): Promise<ApiResponse<FxRates>> {
    const data = await this.fxService.getLatest();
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
