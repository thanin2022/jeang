import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FxRates } from '@cashflow/shared-types';
import { toBkkDateString, toSapDateString, sapDateToIso } from '../../common/util/date';
import { RawTcurrRow } from './fx.types';

@Injectable()
export class FxService {
  constructor(private readonly prisma: PrismaService) {}

  // ดึง FX rates ณ วันที่ระบุ โดยเลือก row ล่าสุดต่อ (fcurr, kurst) ที่ gdatu <= วันนั้น
  async getRates(date: string): Promise<FxRates> {
    const sapDate = date.replace(/-/g, '');

    const rows = await this.prisma.$queryRaw<RawTcurrRow[]>`
      SELECT DISTINCT ON (fcurr, kurst)
        fcurr, tcurr, kurst, gdatu, ukurs::text AS ukurs
      FROM raw_tcurr
      WHERE tcurr = 'THB'
        AND gdatu <= ${sapDate}
      ORDER BY fcurr, kurst, gdatu DESC
    `;

    return {
      as_of_date: date,
      base_currency: 'THB',
      rates: rows.map((r) => ({
        from_currency: r.fcurr.trim(),
        to_currency: r.tcurr.trim(),
        rate_type: r.kurst.trim(),
        rate: parseFloat(r.ukurs ?? '0'),
        valid_from: sapDateToIso(r.gdatu),
      })),
    };
  }

  // ดึง FX rates วันนี้ (Bangkok time)
  async getLatest(): Promise<FxRates> {
    const today = toBkkDateString(new Date());
    return this.getRates(today);
  }

  // แปลง 'YYYY-MM-DD' → 'YYYYMMDD' สำหรับ query
  private toSapDate(iso: string): string {
    return toSapDateString(new Date(iso + 'T12:00:00+07:00'));
  }
}
