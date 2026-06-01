import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import { PrismaClient } from '@cashflow/database';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

// ---------------------------------------------------------------------------
// Model registry — maps Prisma client property key → SQL table name
// ---------------------------------------------------------------------------
const MODELS: Array<{ key: string; table: string }> = [
  { key: 'audEtlRunLog',             table: 'aud_etl_run_log' },
  { key: 'audMappingChangeLog',      table: 'aud_mapping_change_log' },
  { key: 'audReconciliationResult',  table: 'aud_reconciliation_result' },
  { key: 'audUnmappedGlLog',         table: 'aud_unmapped_gl_log' },
  { key: 'audUserActivity',          table: 'aud_user_activity' },
  { key: 'cfCashflowActual',         table: 'cf_cashflow_actual' },
  { key: 'cfCashflowForecast',       table: 'cf_cashflow_forecast' },
  { key: 'cfCashflowScenario',       table: 'cf_cashflow_scenario' },
  { key: 'cfForecastOverride',       table: 'cf_forecast_override' },
  { key: 'mapCfGroup',               table: 'map_cf_group' },
  { key: 'mapCompanyConfig',         table: 'map_company_config' },
  { key: 'mapGlCashflowCategory',    table: 'map_gl_cashflow_category' },
  { key: 'mapPaymentTermRule',       table: 'map_payment_term_rule' },
  { key: 'rawAfko',                  table: 'raw_afko' },
  { key: 'rawAufk',                  table: 'raw_aufk' },
  { key: 'rawBkpf',                  table: 'raw_bkpf' },
  { key: 'rawBpja',                  table: 'raw_bpja' },
  { key: 'rawBsad',                  table: 'raw_bsad' },
  { key: 'rawBsak',                  table: 'raw_bsak' },
  { key: 'rawBseg',                  table: 'raw_bseg' },
  { key: 'rawBsid',                  table: 'raw_bsid' },
  { key: 'rawBsik',                  table: 'raw_bsik' },
  { key: 'rawCosp',                  table: 'raw_cosp' },
  { key: 'rawEina',                  table: 'raw_eina' },
  { key: 'rawEine',                  table: 'raw_eine' },
  { key: 'rawEket',                  table: 'raw_eket' },
  { key: 'rawEkko',                  table: 'raw_ekko' },
  { key: 'rawEkpo',                  table: 'raw_ekpo' },
  { key: 'rawFebep',                 table: 'raw_febep' },
  { key: 'rawFebko',                 table: 'raw_febko' },
  { key: 'rawKeko',                  table: 'raw_keko' },
  { key: 'rawKeph',                  table: 'raw_keph' },
  { key: 'rawKna1',                  table: 'raw_kna1' },
  { key: 'rawKnb1',                  table: 'raw_knb1' },
  { key: 'rawKnvv',                  table: 'raw_knvv' },
  { key: 'rawLfa1',                  table: 'raw_lfa1' },
  { key: 'rawLfb1',                  table: 'raw_lfb1' },
  { key: 'rawLfm1',                  table: 'raw_lfm1' },
  { key: 'rawMara',                  table: 'raw_mara' },
  { key: 'rawMarc',                  table: 'raw_marc' },
  { key: 'rawMbew',                  table: 'raw_mbew' },
  { key: 'rawMdtb',                  table: 'raw_mdtb' },
  { key: 'rawPlaf',                  table: 'raw_plaf' },
  { key: 'rawResb',                  table: 'raw_resb' },
  { key: 'rawSka1',                  table: 'raw_ska1' },
  { key: 'rawSkat',                  table: 'raw_skat' },
  { key: 'rawT001',                  table: 'raw_t001' },
  { key: 'rawT052',                  table: 'raw_t052' },
  { key: 'rawTcurr',                 table: 'raw_tcurr' },
  { key: 'rawVbak',                  table: 'raw_vbak' },
  { key: 'rawVbap',                  table: 'raw_vbap' },
  { key: 'rawVbep',                  table: 'raw_vbep' },
  { key: 'rawVbkd',                  table: 'raw_vbkd' },
  { key: 'rawVbrk',                  table: 'raw_vbrk' },
  { key: 'rawVbrp',                  table: 'raw_vbrp' },
  { key: 'rawVfkk',                  table: 'raw_vfkk' },
  { key: 'rawVttk',                  table: 'raw_vttk' },
  { key: 'rptDashboardSummary',      table: 'rpt_dashboard_summary' },
  { key: 'rptLiquidityKpi',          table: 'rpt_liquidity_kpi' },
  { key: 'rptMonthlyMatrix',         table: 'rpt_monthly_matrix' },
  { key: 'rptWaterfallData',         table: 'rpt_waterfall_data' },
];

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface ModelResult {
  key: string;
  table: string;
  prismaCount: number;
  sqlCount: number;
  countsMatch: boolean;
  findFirstOk: boolean;
  durationMs: number;
  error?: string;
}

interface Report {
  runAt: string;
  databaseUrl: string;
  totalModels: number;
  passed: number;
  failed: number;
  totalDurationMs: number;
  results: ModelResult[];
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main(): Promise<void> {
  const prisma = new PrismaClient({ log: [] });

  console.log('\n========================================');
  console.log('  Cashflow Platform — Prisma Verify DB  ');
  console.log('========================================\n');

  const dbUrl = process.env.DATABASE_URL ?? '(not set)';
  console.log(`DATABASE_URL: ${dbUrl.replace(/:([^@]+)@/, ':***@')}\n`);

  await prisma.$connect();
  console.log('Connected to database.\n');

  const startAll = Date.now();
  const results: ModelResult[] = [];
  let passed = 0;
  let failed = 0;

  for (const { key, table } of MODELS) {
    const t0 = Date.now();
    const result: ModelResult = {
      key,
      table,
      prismaCount: 0,
      sqlCount: 0,
      countsMatch: false,
      findFirstOk: false,
      durationMs: 0,
    };

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const delegate = (prisma as any)[key];
      if (!delegate) {
        throw new Error(`PrismaClient has no property '${key}'`);
      }

      const [prismaCount, sqlRows, firstRow] = await Promise.all([
        delegate.count() as Promise<number>,
        prisma.$queryRawUnsafe<Array<{ cnt: bigint }>>(
          `SELECT COUNT(*) AS cnt FROM "${table}"`
        ),
        delegate.findFirst() as Promise<unknown>,
      ]);

      const sqlCount = Number(sqlRows[0]?.cnt ?? 0);

      result.prismaCount = prismaCount;
      result.sqlCount = sqlCount;
      result.countsMatch = prismaCount === sqlCount;
      result.findFirstOk = prismaCount === 0 ? true : firstRow !== null;

      const ok = result.countsMatch && result.findFirstOk;
      if (ok) {
        passed++;
        console.log(`  ✓  ${table.padEnd(35)} prisma=${prismaCount}  sql=${sqlCount}`);
      } else {
        failed++;
        const reason = !result.countsMatch
          ? `count mismatch (prisma=${prismaCount} sql=${sqlCount})`
          : 'findFirst returned null on non-empty table';
        console.log(`  ✗  ${table.padEnd(35)} ${reason}`);
        result.error = reason;
      }
    } catch (err: unknown) {
      failed++;
      const msg = err instanceof Error ? err.message : String(err);
      result.error = msg;
      console.log(`  ✗  ${table.padEnd(35)} ERROR: ${msg}`);
    }

    result.durationMs = Date.now() - t0;
    results.push(result);
  }

  const totalDurationMs = Date.now() - startAll;

  console.log('\n----------------------------------------');
  console.log(`  ${passed}/${MODELS.length} models passed  (${totalDurationMs}ms total)`);
  console.log('----------------------------------------\n');

  // Save JSON report
  const report: Report = {
    runAt: new Date().toISOString(),
    databaseUrl: dbUrl.replace(/:([^@]+)@/, ':***@'),
    totalModels: MODELS.length,
    passed,
    failed,
    totalDurationMs,
    results,
  };

  const reportsDir = path.resolve(__dirname, '../reports');
  fs.mkdirSync(reportsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const reportPath = path.join(reportsDir, `prisma-verify-${stamp}.json`);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`Report saved → ${reportPath}\n`);

  await prisma.$disconnect();

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
