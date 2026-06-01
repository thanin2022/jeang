'use client';

import { useEffect, useRef, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { X, BookOpen, ListChecks, LayoutList, Lightbulb, BookMarked } from 'lucide-react';
import { useHelp } from '@/contexts/help-context';
import type { HelpContent } from '@/lib/help/types';

// ── Static content imports (all 22 pages) ─────────────────────────────────────

import dashboardHelp         from '@/lib/help/dashboard.json';
import executiveHelp         from '@/lib/help/executive.json';
import salesForecastHelp     from '@/lib/help/planning-sales-forecast.json';
import plancostHelp          from '@/lib/help/planning-plancost.json';
import capacityHelp          from '@/lib/help/planning-capacity.json';
import mrpRunResultsHelp     from '@/lib/help/mrp-run-results.json';
import mrpMaterialsHelp      from '@/lib/help/mrp-materials.json';
import mrpStockHelp          from '@/lib/help/mrp-stock.json';
import mrpProcurementHelp    from '@/lib/help/mrp-procurement.json';
import cashflowHelp          from '@/lib/help/cashflow.json';
import cashflowGlHelp        from '@/lib/help/cashflow-gl.json';
import cashflowActualHelp    from '@/lib/help/cashflow-actual.json';
import fxExposureHelp        from '@/lib/help/fx-exposure.json';
import fxTrendHelp           from '@/lib/help/fx-trend.json';
import fxScheduleHelp        from '@/lib/help/fx-schedule.json';
import varianceSalesHelp     from '@/lib/help/variance-sales.json';
import varianceProductionHelp from '@/lib/help/variance-production.json';
import varianceCostHelp      from '@/lib/help/variance-cost.json';
import varianceCashflowHelp  from '@/lib/help/variance-cashflow.json';
import varianceSummaryHelp   from '@/lib/help/variance-summary.json';
import configureHelp         from '@/lib/help/configure.json';
import configureContractsHelp from '@/lib/help/configure-contracts.json';

// ── Path → content map ────────────────────────────────────────────────────────

const HELP_MAP: Record<string, HelpContent> = {
  '/dashboard':                           dashboardHelp as HelpContent,
  '/dashboard/executive':                 executiveHelp as HelpContent,
  '/dashboard/planning/sales-forecast':   salesForecastHelp as HelpContent,
  '/dashboard/planning/plancost':         plancostHelp as HelpContent,
  '/dashboard/planning/capacity':         capacityHelp as HelpContent,
  '/dashboard/mrp/run-results':           mrpRunResultsHelp as HelpContent,
  '/dashboard/mrp/materials':             mrpMaterialsHelp as HelpContent,
  '/dashboard/mrp/stock':                 mrpStockHelp as HelpContent,
  '/dashboard/mrp/procurement':           mrpProcurementHelp as HelpContent,
  '/dashboard/cashflow':                  cashflowHelp as HelpContent,
  '/dashboard/cashflow-gl':              cashflowGlHelp as HelpContent,
  '/dashboard/cashflow-actual':           cashflowActualHelp as HelpContent,
  '/dashboard/fx/exposure':              fxExposureHelp as HelpContent,
  '/dashboard/fx/trend':                 fxTrendHelp as HelpContent,
  '/dashboard/fx/schedule':              fxScheduleHelp as HelpContent,
  '/dashboard/variance/sales':           varianceSalesHelp as HelpContent,
  '/dashboard/variance/production':      varianceProductionHelp as HelpContent,
  '/dashboard/variance/cost':            varianceCostHelp as HelpContent,
  '/dashboard/variance/cashflow':        varianceCashflowHelp as HelpContent,
  '/dashboard/variance/summary':         varianceSummaryHelp as HelpContent,
  '/dashboard/configure':                configureHelp as HelpContent,
  '/dashboard/configure/contracts':      configureContractsHelp as HelpContent,
};

const FALLBACK: HelpContent = {
  pageTitle: 'คู่มือการใช้งาน',
  pagePath: '',
  overview: 'คู่มือสำหรับหน้านี้กำลังอัปเดต กรุณาติดต่อทีมระบบสารสนเทศเพื่อขอข้อมูลเพิ่มเติม',
  steps: [],
  fields: [],
  tips: [],
  glossary: [],
};

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Strip locale prefix (/th or /en) from pathname */
function stripLocale(pathname: string): string {
  return pathname.replace(/^\/(th|en)/, '') || '/';
}

function getContent(pathname: string): HelpContent {
  const stripped = stripLocale(pathname);
  // Exact match first
  if (HELP_MAP[stripped]) return HELP_MAP[stripped]!;
  // Prefix match (longest prefix wins)
  const match = Object.keys(HELP_MAP)
    .filter((k) => stripped.startsWith(k + '/') || stripped === k)
    .sort((a, b) => b.length - a.length)[0];
  return match ? HELP_MAP[match]! : FALLBACK;
}

// ── Section components ────────────────────────────────────────────────────────

function SectionTitle({ icon: Icon, label }: { icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <Icon className="h-4 w-4 text-primary shrink-0" />
      <h3 className="text-sm font-semibold text-foreground">{label}</h3>
    </div>
  );
}

// ── Main panel ────────────────────────────────────────────────────────────────

export function HelpPanel() {
  const { isOpen, closeHelp } = useHelp();
  const pathname = usePathname();
  const content = getContent(pathname);
  const panelRef = useRef<HTMLDivElement>(null);

  // ESC key close
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape' && isOpen) closeHelp();
  }, [isOpen, closeHelp]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Trap scroll behind overlay on mobile
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  return (
    <>
      {/* Overlay (mobile + desktop) */}
      <div
        aria-hidden="true"
        onClick={closeHelp}
        className={[
          'fixed inset-0 z-40 bg-black/30 backdrop-blur-sm transition-opacity duration-300',
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        ].join(' ')}
      />

      {/* Panel */}
      <aside
        ref={panelRef}
        role="complementary"
        aria-label="คู่มือการใช้งาน"
        aria-hidden={!isOpen}
        className={[
          'fixed top-0 right-0 z-50 h-full w-full sm:w-[420px]',
          'flex flex-col bg-background border-l shadow-2xl',
          'transition-transform duration-300 ease-out',
          isOpen ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b bg-primary/5 shrink-0">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">คู่มือการใช้งาน</p>
              <h2 className="text-sm font-semibold text-foreground leading-tight">{content.pageTitle}</h2>
            </div>
          </div>
          <button
            onClick={closeHelp}
            aria-label="ปิดคู่มือ"
            className="h-8 w-8 flex items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">

          {/* Overview */}
          {content.overview && (
            <section>
              <SectionTitle icon={BookOpen} label="ภาพรวม" />
              <p className="text-sm text-muted-foreground leading-relaxed">{content.overview}</p>
            </section>
          )}

          {/* Steps */}
          {content.steps.length > 0 && (
            <section>
              <SectionTitle icon={ListChecks} label="ขั้นตอนการใช้งาน" />
              <ol className="space-y-2">
                {content.steps.map((step, i) => (
                  <li key={i} className="flex gap-3 text-sm text-foreground">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold mt-0.5">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Fields */}
          {content.fields.length > 0 && (
            <section>
              <SectionTitle icon={LayoutList} label="ช่องข้อมูลสำคัญ" />
              <dl className="space-y-3">
                {content.fields.map((field, i) => (
                  <div key={i} className="rounded-md border bg-muted/30 px-3 py-2">
                    <dt className="text-xs font-semibold text-foreground">{field.name}</dt>
                    <dd className="mt-0.5 text-xs text-muted-foreground leading-relaxed">{field.description}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* Tips */}
          {content.tips.length > 0 && (
            <section>
              <SectionTitle icon={Lightbulb} label="เคล็ดลับ" />
              <ul className="space-y-2">
                {content.tips.map((tip, i) => (
                  <li key={i} className="flex gap-2 text-sm text-foreground">
                    <span className="text-amber-500 shrink-0 mt-0.5">💡</span>
                    <span className="leading-relaxed">{tip}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Glossary */}
          {content.glossary.length > 0 && (
            <section>
              <SectionTitle icon={BookMarked} label="คำศัพท์" />
              <dl className="space-y-2">
                {content.glossary.map((entry, i) => (
                  <div key={i} className="border-l-2 border-primary/30 pl-3">
                    <dt className="text-xs font-semibold text-primary">{entry.term}</dt>
                    <dd className="text-xs text-muted-foreground leading-relaxed">{entry.definition}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

        </div>

        {/* Footer */}
        <div className="shrink-0 border-t px-5 py-3 bg-muted/20">
          <p className="text-[11px] text-muted-foreground text-center">
            กด <kbd className="px-1 py-0.5 rounded border text-[10px] bg-background font-mono">ESC</kbd> หรือคลิกนอกพื้นที่เพื่อปิด
          </p>
        </div>
      </aside>
    </>
  );
}
