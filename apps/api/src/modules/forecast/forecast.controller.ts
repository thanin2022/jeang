import { Controller, Get, Query } from '@nestjs/common';
import { ForecastService } from './forecast.service';
import { PipelineQueryDto } from './dto/pipeline-query.dto';
import {
  ApiResponse,
  ForecastPipeline,
  ScenarioList,
} from '@cashflow/shared-types';
import { toBkkDateString } from '../../common/util/date';

@Controller('forecast')
export class ForecastController {
  constructor(private readonly forecastService: ForecastService) {}

  // GET /api/v1/forecast/pipeline?from=&to=&scenario=BASE
  @Get('pipeline')
  async getPipeline(
    @Query() query: PipelineQueryDto,
  ): Promise<ApiResponse<ForecastPipeline>> {
    const todayBkk = toBkkDateString(new Date());

    // ค่า default: 30 วันก่อนถึง 6 เดือนข้างหน้า
    const from = query.from ?? todayBkk;
    const toDate = query.to ?? (() => {
      const d = new Date(todayBkk + 'T00:00:00+07:00');
      d.setMonth(d.getMonth() + 6);
      return toBkkDateString(d);
    })();
    const scenario = query.scenario ?? 'BASE';

    const data = await this.forecastService.getPipeline(from, toDate, scenario);
    return {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
        scenario,
        period: { from, to: toDate },
      },
    };
  }

  // GET /api/v1/forecast/scenarios
  @Get('scenarios')
  async getScenarios(): Promise<ApiResponse<ScenarioList>> {
    const data = await this.forecastService.getScenarios();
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
