import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdatePartnerConfigDto } from './dto/update-partner-config.dto';
import { CreateOverrideDto } from './dto/create-override.dto';
import type {
  PartnerPaymentConfig,
  PartnerPaymentConfigListResponse,
  CashflowOverride,
} from '@cashflow/shared-types';

@Injectable()
export class ConfigureService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Partner Payment Config ──────────────────────────────────────────────

  async listPartnerConfigs(
    type?: 'C' | 'V',
  ): Promise<PartnerPaymentConfigListResponse> {
    const rows = await this.prisma.cfgPartnerPaymentConfig.findMany({
      where: type ? { partner_type: type } : undefined,
      orderBy: [{ partner_type: 'asc' }, { partner_no: 'asc' }],
    });

    const configs: PartnerPaymentConfig[] = rows.map((r) => ({
      partner_no:        r.partner_no,
      partner_type:      r.partner_type as 'C' | 'V',
      partner_name:      r.partner_name ?? r.partner_no,
      billing_day:       r.billing_day ?? 0,
      payment_term_days: r.payment_term_days ?? 30,
      trade_type:        (r.trade_type ?? 'domestic') as PartnerPaymentConfig['trade_type'],
      transit_days:      r.transit_days ?? 0,
      down_payment_pct:  Number(r.down_payment_pct ?? 0),
      usance_days:       r.usance_days ?? 0,
      round_to_eom:      r.round_to_eom ?? false,
      incoterm:          r.incoterm ?? null,
      currency:          r.currency ?? 'THB',
      notes:             r.notes ?? null,
      updated_at:        r.updated_at?.toISOString() ?? null,
    }));

    return { total: configs.length, configs };
  }

  async getPartnerConfig(partnerNo: string): Promise<PartnerPaymentConfig> {
    const r = await this.prisma.cfgPartnerPaymentConfig.findUnique({
      where: { partner_no: partnerNo },
    });
    if (!r) throw new NotFoundException(`Partner config '${partnerNo}' not found`);

    return {
      partner_no:        r.partner_no,
      partner_type:      r.partner_type as 'C' | 'V',
      partner_name:      r.partner_name ?? r.partner_no,
      billing_day:       r.billing_day ?? 0,
      payment_term_days: r.payment_term_days ?? 30,
      trade_type:        (r.trade_type ?? 'domestic') as PartnerPaymentConfig['trade_type'],
      transit_days:      r.transit_days ?? 0,
      down_payment_pct:  Number(r.down_payment_pct ?? 0),
      usance_days:       r.usance_days ?? 0,
      round_to_eom:      r.round_to_eom ?? false,
      incoterm:          r.incoterm ?? null,
      currency:          r.currency ?? 'THB',
      notes:             r.notes ?? null,
      updated_at:        r.updated_at?.toISOString() ?? null,
    };
  }

  async upsertPartnerConfig(
    partnerNo: string,
    dto: UpdatePartnerConfigDto,
  ): Promise<PartnerPaymentConfig> {
    const r = await this.prisma.cfgPartnerPaymentConfig.upsert({
      where: { partner_no: partnerNo },
      update: {
        ...(dto.partner_name      !== undefined && { partner_name:      dto.partner_name }),
        ...(dto.billing_day       !== undefined && { billing_day:       dto.billing_day }),
        ...(dto.payment_term_days !== undefined && { payment_term_days: dto.payment_term_days }),
        ...(dto.trade_type        !== undefined && { trade_type:        dto.trade_type }),
        ...(dto.transit_days      !== undefined && { transit_days:      dto.transit_days }),
        ...(dto.down_payment_pct  !== undefined && { down_payment_pct:  dto.down_payment_pct }),
        ...(dto.usance_days       !== undefined && { usance_days:       dto.usance_days }),
        ...(dto.round_to_eom      !== undefined && { round_to_eom:      dto.round_to_eom }),
        ...(dto.incoterm          !== undefined && { incoterm:          dto.incoterm }),
        ...(dto.currency          !== undefined && { currency:          dto.currency }),
        ...(dto.notes             !== undefined && { notes:             dto.notes }),
        updated_at: new Date(),
      },
      create: {
        partner_no:        partnerNo,
        partner_type:      'C',    // default; caller should supply via initial create
        partner_name:      dto.partner_name,
        billing_day:       dto.billing_day ?? 0,
        payment_term_days: dto.payment_term_days ?? 30,
        trade_type:        dto.trade_type ?? 'domestic',
        transit_days:      dto.transit_days ?? 0,
        down_payment_pct:  dto.down_payment_pct ?? 0,
        usance_days:       dto.usance_days ?? 0,
        round_to_eom:      dto.round_to_eom ?? false,
        incoterm:          dto.incoterm ?? null,
        currency:          dto.currency ?? 'THB',
        notes:             dto.notes ?? null,
        created_by:        'WEB',
        updated_by:        'WEB',
      },
    });

    return this.getPartnerConfig(r.partner_no);
  }

  // ─── Cashflow Overrides ───────────────────────────────────────────────────

  async listOverrides(partnerNo?: string, scenarioCode?: string): Promise<CashflowOverride[]> {
    const rows = await this.prisma.cfgCashflowOverride.findMany({
      where: {
        is_active: true,
        ...(partnerNo   ? { partner_no:    partnerNo }   : {}),
        ...(scenarioCode ? { scenario_code: scenarioCode } : {}),
      },
      orderBy: { created_at: 'desc' },
      take: 200,
    });

    return rows.map(this.mapOverride);
  }

  async createOverride(dto: CreateOverrideDto): Promise<CashflowOverride> {
    const r = await this.prisma.cfgCashflowOverride.create({
      data: {
        source_cf_id:    dto.source_cf_id ? BigInt(dto.source_cf_id) : null,
        source_doc_no:   dto.source_doc_no ?? null,
        partner_no:      dto.partner_no ?? null,
        partner_name:    dto.partner_name ?? null,
        cf_group:        dto.cf_group ?? null,
        cf_category:     dto.cf_category ?? null,
        scenario_code:   dto.scenario_code ?? 'BASE',
        override_type:   dto.override_type,
        original_date:   dto.original_date ? new Date(dto.original_date) : null,
        new_date:        dto.new_date       ? new Date(dto.new_date)       : null,
        original_amount: dto.original_amount ?? null,
        new_amount:      dto.new_amount      ?? null,
        reason:          dto.reason,
        created_by:      dto.created_by ?? 'WEB',
        is_active:       true,
      },
    });

    // If source_cf_id provided, mark the forecast row as overridden
    if (dto.source_cf_id) {
      await this.prisma.cfCashflowForecast.update({
        where: { cf_id: BigInt(dto.source_cf_id) },
        data: {
          is_overridden: true,
          override_id:   r.override_id,
        },
      });
    }

    return this.mapOverride(r);
  }

  async deleteOverride(overrideId: number): Promise<void> {
    const r = await this.prisma.cfgCashflowOverride.findUnique({
      where: { override_id: BigInt(overrideId) },
    });
    if (!r) throw new NotFoundException(`Override #${overrideId} not found`);

    await this.prisma.cfgCashflowOverride.update({
      where: { override_id: BigInt(overrideId) },
      data: { is_active: false },
    });

    // Un-mark the forecast row if linked
    if (r.source_cf_id) {
      await this.prisma.cfCashflowForecast.update({
        where: { cf_id: r.source_cf_id },
        data: { is_overridden: false, override_id: null },
      });
    }
  }

  private mapOverride(r: {
    override_id: bigint;
    source_cf_id: bigint | null;
    source_doc_no: string | null;
    partner_no: string | null;
    partner_name: string | null;
    cf_group: string | null;
    cf_category: string | null;
    scenario_code: string | null;
    override_type: string;
    original_date: Date | null;
    new_date: Date | null;
    original_amount: object | null;
    new_amount: object | null;
    reason: string;
    created_by: string | null;
    created_at: Date | null;
    is_active: boolean | null;
  }): CashflowOverride {
    return {
      override_id:     Number(r.override_id),
      source_cf_id:    r.source_cf_id ? Number(r.source_cf_id) : null,
      source_doc_no:   r.source_doc_no,
      partner_no:      r.partner_no,
      partner_name:    r.partner_name,
      cf_group:        r.cf_group,
      cf_category:     r.cf_category,
      scenario_code:   r.scenario_code ?? 'BASE',
      override_type:   r.override_type as CashflowOverride['override_type'],
      original_date:   r.original_date?.toISOString().slice(0, 10) ?? null,
      new_date:        r.new_date?.toISOString().slice(0, 10) ?? null,
      original_amount: r.original_amount ? Number(r.original_amount) : null,
      new_amount:      r.new_amount      ? Number(r.new_amount)      : null,
      reason:          r.reason,
      created_by:      r.created_by ?? 'WEB',
      created_at:      r.created_at?.toISOString() ?? new Date().toISOString(),
      is_active:       r.is_active ?? true,
    };
  }
}
