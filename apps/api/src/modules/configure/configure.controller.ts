import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ConfigureService } from './configure.service';
import { UpdatePartnerConfigDto } from './dto/update-partner-config.dto';
import { CreateOverrideDto } from './dto/create-override.dto';
import type {
  ApiResponse,
  PartnerPaymentConfig,
  PartnerPaymentConfigListResponse,
  CashflowOverride,
} from '@cashflow/shared-types';

@Controller('configure')
export class ConfigureController {
  constructor(private readonly configureService: ConfigureService) {}

  // ─── Partner Payment Config ──────────────────────────────────────────────

  // GET /api/v1/configure/partner-config?type=C
  @Get('partner-config')
  async listPartnerConfigs(
    @Query('type') type?: string,
  ): Promise<ApiResponse<PartnerPaymentConfigListResponse>> {
    const validType = type === 'C' || type === 'V' ? type : undefined;
    const data = await this.configureService.listPartnerConfigs(validType);
    return {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
      },
    };
  }

  // GET /api/v1/configure/partner-config/:partnerNo
  @Get('partner-config/:partnerNo')
  async getPartnerConfig(
    @Param('partnerNo') partnerNo: string,
  ): Promise<ApiResponse<PartnerPaymentConfig>> {
    const data = await this.configureService.getPartnerConfig(partnerNo);
    return {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
      },
    };
  }

  // PUT /api/v1/configure/partner-config/:partnerNo
  @Put('partner-config/:partnerNo')
  async upsertPartnerConfig(
    @Param('partnerNo') partnerNo: string,
    @Body() dto: UpdatePartnerConfigDto,
  ): Promise<ApiResponse<PartnerPaymentConfig>> {
    const data = await this.configureService.upsertPartnerConfig(partnerNo, dto);
    return {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
      },
    };
  }

  // ─── Overrides ────────────────────────────────────────────────────────────

  // GET /api/v1/configure/overrides?partner_no=C001&scenario_code=BASE
  @Get('overrides')
  async listOverrides(
    @Query('partner_no')   partnerNo?: string,
    @Query('scenario_code') scenarioCode?: string,
  ): Promise<ApiResponse<{ total: number; overrides: CashflowOverride[] }>> {
    const overrides = await this.configureService.listOverrides(partnerNo, scenarioCode);
    return {
      data: { total: overrides.length, overrides },
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
      },
    };
  }

  // POST /api/v1/configure/overrides
  @Post('overrides')
  async createOverride(
    @Body() dto: CreateOverrideDto,
  ): Promise<ApiResponse<CashflowOverride>> {
    const data = await this.configureService.createOverride(dto);
    return {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
      },
    };
  }

  // DELETE /api/v1/configure/overrides/:id
  @Delete('overrides/:id')
  async deleteOverride(
    @Param('id') id: string,
  ): Promise<ApiResponse<{ deleted: boolean }>> {
    await this.configureService.deleteOverride(Number(id));
    return {
      data: { deleted: true },
      meta: {
        generated_at: new Date().toISOString(),
        company_code: '1000',
        currency: 'THB',
      },
    };
  }
}
