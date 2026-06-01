import { Controller, Get, Query } from '@nestjs/common';
import { CashflowService } from './cashflow.service';
import { ByGlGroupQueryDto } from './dto/by-gl-group-query.dto';
import { DocumentsQueryDto } from './dto/documents-query.dto';
import { MatrixQueryDto } from './dto/matrix-query.dto';
import { PartnersQueryDto } from './dto/partners-query.dto';
import { WaterfallQueryDto } from './dto/waterfall-query.dto';
import {
  ApiResponse,
  ByGlGroupResponse,
  CashflowMatrix,
  DocumentsResponse,
  PartnersResponse,
  Waterfall,
} from '@cashflow/shared-types';

@Controller('cashflow')
export class CashflowController {
  constructor(private readonly cashflowService: CashflowService) {}

  // GET /api/v1/cashflow/matrix?from=&to=&scenario=BASE&granularity=month
  @Get('matrix')
  async getMatrix(
    @Query() query: MatrixQueryDto,
  ): Promise<ApiResponse<CashflowMatrix>> {
    const scenario = query.scenario ?? 'BASE';
    const granularity = query.granularity ?? 'month';
    const data = await this.cashflowService.getMatrix(
      query.from,
      query.to,
      scenario,
      granularity,
    );
    return {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
        scenario,
        period: { from: query.from ?? '', to: query.to ?? '' },
      },
    };
  }

  // GET /api/v1/cashflow/waterfall?scenario=BASE
  @Get('waterfall')
  async getWaterfall(
    @Query() query: WaterfallQueryDto,
  ): Promise<ApiResponse<Waterfall>> {
    const scenario = query.scenario ?? 'BASE';
    const data = await this.cashflowService.getWaterfall(scenario);
    return {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
        scenario,
      },
    };
  }

  // GET /api/v1/cashflow/by-gl-group?from=&to=&type=actual&scenario=BASE&granularity=month
  @Get('by-gl-group')
  async getByGlGroup(
    @Query() query: ByGlGroupQueryDto,
  ): Promise<ApiResponse<ByGlGroupResponse>> {
    const scenario    = query.scenario    ?? 'BASE';
    const type        = query.type        ?? 'actual';
    const granularity = query.granularity ?? 'month';
    const data = await this.cashflowService.getByGlGroup(
      query.from,
      query.to,
      type,
      scenario,
      granularity,
    );
    return {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
        scenario,
        period: { from: query.from ?? '', to: query.to ?? '' },
      },
    };
  }

  // GET /api/v1/cashflow/partners?from=&to=&type=actual&gl_group=CFOI1&granularity=month&limit=20
  @Get('partners')
  async getPartners(
    @Query() query: PartnersQueryDto,
  ): Promise<ApiResponse<PartnersResponse>> {
    const scenario    = query.scenario    ?? 'BASE';
    const type        = query.type        ?? 'actual';
    const limit       = query.limit       ?? 20;
    const granularity = query.granularity ?? 'month';
    const data = await this.cashflowService.getPartners(
      query.from,
      query.to,
      type,
      scenario,
      query.gl_group,
      query.cf_category,
      query.cf_group,
      limit,
      granularity,
    );
    return {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
        scenario,
        period: { from: data.from, to: data.to },
      },
    };
  }

  // GET /api/v1/cashflow/documents?from=&to=&gl_group=CFOO1&gl_account=2111100&cf_category=...&limit=50
  @Get('documents')
  async getDocuments(
    @Query() query: DocumentsQueryDto,
  ): Promise<ApiResponse<DocumentsResponse>> {
    const limit = query.limit ?? 50;
    const data = await this.cashflowService.getDocuments(
      query.from,
      query.to,
      query.gl_group,
      query.gl_account,
      query.partner_no,
      query.cf_category,
      query.cf_group,
      query.type ?? 'actual',
      query.scenario ?? 'BASE',
      limit,
    );
    return {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
        period: { from: data.from, to: data.to },
      },
    };
  }
}
