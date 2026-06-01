import { Controller, Get, Query } from '@nestjs/common';
import { BudgetService } from './budget.service';
import { BudgetQueryDto } from './dto/budget-query.dto';
import { ApiResponse, BudgetVsActual } from '@cashflow/shared-types';
import { toBkkDateString } from '../../common/util/date';

@Controller('budget')
export class BudgetController {
  constructor(private readonly budgetService: BudgetService) {}

  // GET /api/v1/budget/vs-actual?year=2025&period=ytd
  @Get('vs-actual')
  async getVsActual(
    @Query() query: BudgetQueryDto,
  ): Promise<ApiResponse<BudgetVsActual>> {
    const bkkToday = toBkkDateString(new Date());
    const year = query.year ?? parseInt(bkkToday.slice(0, 4), 10);
    const period = query.period ?? 'ytd';

    const data = await this.budgetService.getVsActual(year, period);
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
