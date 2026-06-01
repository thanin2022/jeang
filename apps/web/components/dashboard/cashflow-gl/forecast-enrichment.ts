/**
 * forecast-enrichment.ts
 *
 * Client-side mock-enrichment that classifies a DocumentItem into one of three
 * forecast-calculation paths and synthesises the derived timing fields needed
 * by CalculationTab.
 *
 * In production these fields will be populated by the SAP ETL pipeline
 * (PLAF, MDTB, MARC, EINE, BSAK). Until then, all values are deterministically
 * derived from the document's existing fields so the UI can demonstrate the
 * correct structure.
 */

import type { DocumentItem, PartnerPaymentConfig } from '@cashflow/shared-types';

// ── Public types ───────────────────────────────────────────────────────────────

export type ForecastSource   = 'PO_BASED' | 'MRP_PLANNED' | 'HISTORICAL_PATTERN';
export type PoStatus         = 'NOT_YET_RELEASED' | 'OVERDUE';
export type RequirementSource = 'PRODUCTION_ORDER' | 'SAFETY_STOCK' | 'SALES_ORDER';
export type DeliverySource   = 'INFO_RECORD' | 'MATERIAL_MASTER' | 'DEFAULT';
export type PayTermSource    = 'LFM1' | 'LFB1' | 'DEFAULT';

export type MrpData = {
  materialCode: string;
  materialDesc: string;
  plantCode: string;
  plannedOrderNo: string;
  plannedQty: number;
  plannedUOM: string;
  plannedValue: number;
  requirementDate: string;         // when material is needed in production
  requirementSource: RequirementSource;
  productionOrderRef: string;
  plannedDeliveryDays: number;     // APLFZ from EINE
  plannedDeliverySource: DeliverySource;
  vendorName: string;
  vendorNo: string;
  grProcessingDays: number;        // WEBAZ from MARC
  suggestedPOReleaseDate: string;  // requirementDate − delivery − GR
  poStatus: PoStatus;
  expectedGRDate: string;
  billingCycleDays: number;
  expectedBillingDate: string;
  paymentTerm: string;
  paymentTermDays: number;
  paymentTermSource: PayTermSource;
  systemCalculatedPayDate: string; // equals doc.cashflow_date
};

export type HistoricalData = {
  avgPayDay: number;        // average day-of-month for payment
  stdDev: number;           // standard deviation in days
  confidence: number;       // 0–1
  sampleSize: number;       // months of history used
  estimatedPayDate: string;
  referenceMonth: string;   // 'YYYY-MM'
};

export type EnrichedDoc = {
  forecastSource: ForecastSource;
  mrp?: MrpData;
  historical?: HistoricalData;
};

// ── Internal helpers ───────────────────────────────────────────────────────────

/** Deterministic hash — positive integer from any string */
function docHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function addDaysStr(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// "today" for OVERDUE comparison — matches currentDate in MEMORY.md
const REFERENCE_TODAY = '2026-05-26';

// ── Category classification ────────────────────────────────────────────────────

/** These categories come from recurring scheduled payments — no PO/MRP involved */
const HISTORICAL_CATEGORIES = new Set([
  'Salary & Wages',
  'Tax Payments',
  'Utility & Overhead',
  'Dividend Payment',
  'Capital Injection',
]);

const HISTORICAL_PAY_DAYS: Record<string, { day: number; stdDev: number; confidence: number }> = {
  'Salary & Wages':    { day: 25, stdDev: 2, confidence: 0.96 },
  'Tax Payments':      { day: 15, stdDev: 1, confidence: 0.98 },
  'Utility & Overhead':{ day: 10, stdDev: 3, confidence: 0.92 },
  'Dividend Payment':  { day: 28, stdDev: 1, confidence: 0.99 },
  'Capital Injection': { day: 1,  stdDev: 2, confidence: 0.94 },
};

// ── Mock master-data pools ─────────────────────────────────────────────────────

const MATERIALS = [
  { code: 'RM-00123', desc: 'เหล็กแผ่น SS400',          uom: 'KG',  baseVal: 245_000 },
  { code: 'RM-00456', desc: 'อะลูมิเนียมแผ่น 3mm',       uom: 'KG',  baseVal: 180_000 },
  { code: 'RM-00789', desc: 'พลาสติก ABS เกรด A',        uom: 'KG',  baseVal:  95_000 },
  { code: 'MAT-1001', desc: 'น้ำมันหล่อลื่น ISO VG46',   uom: 'LTR', baseVal:  32_000 },
  { code: 'MAT-2001', desc: 'อะไหล่เครื่องจักร CNC',     uom: 'EA',  baseVal: 420_000 },
  { code: 'RM-00321', desc: 'ทองแดงแท่งเกรด C101',       uom: 'KG',  baseVal: 310_000 },
];

const VENDORS_MRP = [
  { name: 'บจก. เหล็กไทย สตีล',       no: '0000000150' },
  { name: 'หจก. อะลูมินัม โปรดักส์',   no: '0000000162' },
  { name: 'บจก. TPI พลาสติก',         no: '0000000175' },
  { name: 'บจก. ลูบริแคนท์ สยาม',     no: '0000000188' },
  { name: 'บจก. อินดัสเทรียล พาร์ทส', no: '0000000203' },
];

// ── Cell-level source colours ──────────────────────────────────────────────────

export type SourceColorConfig = {
  bg: string;
  border: string;
  dot: string;
};

/** Per-source colour palette — consumed by matrix cells and the source legend */
export const SOURCE_COLORS: Record<ForecastSource, SourceColorConfig> = {
  PO_BASED:           { bg: 'rgba(59, 130, 246, 0.10)',  border: 'rgba(59, 130, 246, 0.35)',  dot: '#2563eb' },
  MRP_PLANNED:        { bg: 'rgba(234, 179, 8, 0.12)',   border: 'rgba(234, 179, 8, 0.40)',   dot: '#a16207' },
  HISTORICAL_PATTERN: { bg: 'rgba(107, 114, 128, 0.08)', border: 'rgba(107, 114, 128, 0.30)', dot: '#4b5563' },
};

/**
 * Deterministic forecast-source classification for a matrix cell.
 * A cell aggregates multiple documents; this function simulates the set of
 * forecast calculation paths present in those documents (used for Task 3 coloring).
 *
 * Priority returned:
 *   - Historical categories → always ['HISTORICAL_PATTERN']
 *   - Partner-level         → single source (more specific)
 *   - Category/group-level  → occasional mixed ('PO_BASED' + 'MRP_PLANNED')
 */
export function getCellForecastSources(params: {
  cfCategory?: string | null;
  glGroup?: string | null;
  partnerNo?: string | null;
  period: string;
}): ForecastSource[] {
  const { cfCategory, glGroup, partnerNo, period } = params;

  // Historical categories are always a single HISTORICAL source
  if (cfCategory && HISTORICAL_CATEGORIES.has(cfCategory)) {
    return ['HISTORICAL_PATTERN'];
  }

  const key = `${glGroup ?? ''}::${cfCategory ?? ''}::${partnerNo ?? ''}::${period}`;
  const h = docHash(key);

  // Partner-level: single-document-like → single source
  if (partnerNo) {
    return h % 5 === 0 ? ['MRP_PLANNED'] : ['PO_BASED'];
  }

  // Category-level: occasional mixed (cell covers multiple documents)
  if (cfCategory) {
    if (h % 5 === 0) return ['MRP_PLANNED'];
    if (h % 7 === 1) return ['PO_BASED', 'MRP_PLANNED'];
    return ['PO_BASED'];
  }

  // Group-level: spans many categories → higher mix chance
  if (h % 5 === 0) return ['MRP_PLANNED'];
  if (h % 3 === 1) return ['PO_BASED', 'MRP_PLANNED'];
  return ['PO_BASED'];
}

// ── Public enrichment function ─────────────────────────────────────────────────

export function enrichDocWithForecastSource(
  doc: DocumentItem,
  config?: PartnerPaymentConfig | null,
): EnrichedDoc {
  const h = docHash(doc.source_doc_no ?? doc.cashflow_date ?? 'x');

  // Historical-pattern categories are always classified as such
  if (HISTORICAL_CATEGORIES.has(doc.cf_category)) {
    return buildHistorical(doc);
  }

  // ~20 % of remaining documents → MRP-planned (deterministic, hash-based)
  if (h % 5 === 0) {
    return buildMrp(doc, h, config);
  }

  return { forecastSource: 'PO_BASED' };
}

// ── Path builders ──────────────────────────────────────────────────────────────

function buildHistorical(doc: DocumentItem): EnrichedDoc {
  const cfg = HISTORICAL_PAY_DAYS[doc.cf_category] ?? { day: 20, stdDev: 3, confidence: 0.88 };
  const ym = doc.cashflow_date.slice(0, 7);
  // clamp day to valid range for the month
  const lastDay = new Date(Number(ym.split('-')[0]), Number(ym.split('-')[1]), 0).getDate();
  const day = Math.min(cfg.day, lastDay);
  const estimatedPayDate = `${ym}-${String(day).padStart(2, '0')}`;

  return {
    forecastSource: 'HISTORICAL_PATTERN',
    historical: {
      avgPayDay:        cfg.day,
      stdDev:           cfg.stdDev,
      confidence:       cfg.confidence,
      sampleSize:       12,
      estimatedPayDate,
      referenceMonth:   ym,
    },
  };
}

function buildMrp(
  doc: DocumentItem,
  h: number,
  config?: PartnerPaymentConfig | null,
): EnrichedDoc {
  const mat       = MATERIALS[h % MATERIALS.length];
  const vendor    = VENDORS_MRP[h % VENDORS_MRP.length];

  const payTermDays       = config?.payment_term_days ?? 30;
  const billingCycleDays  = config?.billing_day ? Math.max(5, config.billing_day - 3) : 15;
  const plannedDelivery   = 20 + (h % 21);   // 20–40 days
  const grProcessing      = 2  + (h % 4);    // 2–5 days

  // Work backwards from the known pay date
  const payDate             = doc.cashflow_date;
  const expectedBillingDate = addDaysStr(payDate,            -payTermDays);
  const expectedGRDate      = addDaysStr(expectedBillingDate,-billingCycleDays);
  const suggestedPO         = addDaysStr(expectedGRDate,     -plannedDelivery);
  const requirementDate     = addDaysStr(expectedGRDate,      grProcessing);

  const poStatus: PoStatus = suggestedPO < REFERENCE_TODAY ? 'OVERDUE' : 'NOT_YET_RELEASED';

  const plannedOrderNo = `PL-${String(10_000_000 + (h % 90_000_000)).slice(0, 8)}`;
  const prodOrderRef   = `1000${String(100_000 + (h % 900_000))}`;
  const plannedQty     = 100 + (h % 901);
  const plannedValue   = Math.round(mat.baseVal * (0.8 + (h % 40) / 100));

  const reqSource: RequirementSource =
    h % 3 === 0 ? 'SAFETY_STOCK' :
    h % 3 === 1 ? 'SALES_ORDER'  : 'PRODUCTION_ORDER';

  return {
    forecastSource: 'MRP_PLANNED',
    mrp: {
      materialCode:            mat.code,
      materialDesc:            mat.desc,
      plantCode:               '1000',
      plannedOrderNo,
      plannedQty,
      plannedUOM:              mat.uom,
      plannedValue,
      requirementDate,
      requirementSource:       reqSource,
      productionOrderRef:      prodOrderRef,
      plannedDeliveryDays:     plannedDelivery,
      plannedDeliverySource:   'INFO_RECORD',
      vendorName:              vendor.name,
      vendorNo:                vendor.no,
      grProcessingDays:        grProcessing,
      suggestedPOReleaseDate:  suggestedPO,
      poStatus,
      expectedGRDate,
      billingCycleDays,
      expectedBillingDate,
      paymentTerm:             `N${String(payTermDays).padStart(3, '0')}`,
      paymentTermDays:         payTermDays,
      paymentTermSource:       config ? 'LFM1' : 'DEFAULT',
      systemCalculatedPayDate: payDate,
    },
  };
}
