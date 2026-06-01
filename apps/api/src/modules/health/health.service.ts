import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { HealthStatus } from '@cashflow/shared-types';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<HealthStatus> {
    let dbStatus: 'ok' | 'error' = 'error';
    let cfActualRows = 0;

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      cfActualRows = await this.prisma.cfCashflowActual.count();
      dbStatus = 'ok';
    } catch {
      dbStatus = 'error';
    }

    return {
      status: dbStatus === 'ok' ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      version: '1.0.0-step2',
      services: {
        database: dbStatus,
      },
      cf_actual_rows: cfActualRows,
    };
  }
}
