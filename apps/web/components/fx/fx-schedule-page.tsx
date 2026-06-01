'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, X, List, Grid } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { SHIPPING_CONDITIONS } from '@/lib/mock/mockShippingConditions';

// ── Types ─────────────────────────────────────────────────────────────────────

type EventType = 'export' | 'import' | 'payment';

type ScheduleEvent = {
  id: string;
  date: number; // day of month
  type: EventType;
  emoji: string;
  title: string;
  ref: string;
  incoterm?: string;
  currency: string;
  amount: string;
  details: string;
  blNo?: string;
  deposit?: number;
  balance?: number;
  status: 'Confirmed' | 'In Transit' | 'Completed' | 'Due';
};

// ── Data ──────────────────────────────────────────────────────────────────────

const MAY_EVENTS: ScheduleEvent[] = [
  {
    id: 'e1',
    date: 2,
    type: 'export',
    emoji: '📦',
    title: 'Export AW → HK',
    ref: 'SO-2026-0412',
    incoterm: 'FOB',
    currency: 'USD',
    amount: '$185,000',
    details: 'AW Series export to Hong Kong distributor. FOB Laem Chabang Port.',
    blNo: 'BL-2026-0412-HK',
    deposit: 30,
    balance: 70,
    status: 'Completed',
  },
  {
    id: 'e2',
    date: 5,
    type: 'import',
    emoji: '📥',
    title: 'Import Steel',
    ref: 'PO-4500001234',
    currency: 'THB',
    amount: '฿1,800,000',
    details: 'Steel Sheet WJ (SS400) — 60,000 KG arrival at Rayong Port. GR pending customs clearance.',
    status: 'In Transit',
  },
  {
    id: 'e3',
    date: 8,
    type: 'payment',
    emoji: '💰',
    title: 'AP Payment — NSK Japan',
    ref: 'AP-2026-NSK-05',
    currency: 'USD',
    amount: '$84,000',
    details: 'Payment due to NSK Ltd. for Bearing 6204 (30,000 EA). Invoice INV-NSK-2026-0422.',
    deposit: 0,
    balance: 100,
    status: 'Due',
  },
  {
    id: 'e4',
    date: 12,
    type: 'export',
    emoji: '📦',
    title: 'Export WJ → EU',
    ref: 'SO-2026-0415',
    incoterm: 'CIF',
    currency: 'EUR',
    amount: '€42,500',
    details: 'WJ Series export to European distributor. CIF Rotterdam. Includes insurance ≈€420.',
    blNo: 'BL-2026-0415-EU',
    deposit: 20,
    balance: 80,
    status: 'Confirmed',
  },
  {
    id: 'e5',
    date: 15,
    type: 'import',
    emoji: '📥',
    title: 'Import PCB',
    ref: 'PO-SZ-2026-0411',
    currency: 'CNY',
    amount: '¥280,000',
    details: 'PCB Main Board AW from Shenzhen PCB Co. Air freight to Suvarnabhumi. 50,000 EA.',
    status: 'In Transit',
  },
  {
    id: 'e6',
    date: 18,
    type: 'export',
    emoji: '📦',
    title: 'Export CDU KKC → USA',
    ref: 'SO-2026-0420',
    incoterm: 'FOB',
    currency: 'USD',
    amount: '$215,000',
    details: 'CDU KKC Series export to US distributor. FOB Laem Chabang. 2×40ft container.',
    blNo: 'BL-2026-0420-US',
    deposit: 30,
    balance: 70,
    status: 'Confirmed',
  },
  {
    id: 'e7',
    date: 22,
    type: 'payment',
    emoji: '💰',
    title: 'AP Payment — Furukawa',
    ref: 'AP-2026-FUR-05',
    currency: 'USD',
    amount: '$180,000',
    details: 'Payment to Furukawa Copper for Copper Wire Cu101 (20,000 KG). Invoice INV-FUR-2026-0408.',
    status: 'Due',
  },
  {
    id: 'e8',
    date: 25,
    type: 'import',
    emoji: '📥',
    title: 'Import GR — Steel Sheet',
    ref: 'PO-4500001234-GR',
    currency: 'THB',
    amount: '60,000 KG',
    details: 'Goods receipt for Steel Sheet WJ (SS400). 60,000 KG confirmed at Plant 1000 Rayong.',
    status: 'Confirmed',
  },
  {
    id: 'e9',
    date: 28,
    type: 'payment',
    emoji: '💰',
    title: 'AP Payment — Shenzhen PCB',
    ref: 'AP-2026-SZ-05',
    currency: 'USD',
    amount: '$95,000',
    details: 'Payment to Shenzhen PCB for PCB Main Board AW (50,000 EA). Invoice INV-SZ-2026-0415.',
    status: 'Due',
  },
  {
    id: 'e10',
    date: 30,
    type: 'export',
    emoji: '📦',
    title: 'Export AE/AEL → East Asia',
    ref: 'SO-2026-0425',
    incoterm: 'CIF',
    currency: 'USD',
    amount: '$92,000',
    details: 'AE/AEL Series export to East Asia (Vietnam + Indonesia). CIF Ho Chi Minh City.',
    blNo: 'BL-2026-0425-EA',
    deposit: 30,
    balance: 70,
    status: 'Confirmed',
  },
];

// ── Calendar grid for May 2026 ────────────────────────────────────────────────
// May 1, 2026 = Friday (day 5, index 4 in Mon-Sun grid)
// So Mon row starts: Apr 27(null), Apr 28(null), Apr 29(null), Apr 30(null), May 1, May 2, May 3

const MAY_GRID: (number | null)[][] = [
  [null, null, null, null, 1, 2, 3],
  [4, 5, 6, 7, 8, 9, 10],
  [11, 12, 13, 14, 15, 16, 17],
  [18, 19, 20, 21, 22, 23, 24],
  [25, 26, 27, 28, 29, 30, 31],
];

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// ── Event color ───────────────────────────────────────────────────────────────

const EVENT_COLORS: Record<EventType, string> = {
  export:  'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 border-green-200',
  import:  'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border-blue-200',
  payment: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-red-200',
};

const STATUS_BADGE: Record<string, string> = {
  Confirmed:  'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  'In Transit': 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  Completed:  'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  Due:        'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
};

// ── Event Detail Modal ────────────────────────────────────────────────────────

function EventModal({ event, onClose }: { event: ScheduleEvent; onClose: () => void }) {
  const sc = SHIPPING_CONDITIONS.find((s) => s.incoterm === event.incoterm);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="relative w-full max-w-md rounded-xl bg-background border shadow-xl p-6 mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-start gap-3 mb-4">
          <span className="text-2xl">{event.emoji}</span>
          <div>
            <h2 className="text-base font-semibold">{event.title}</h2>
            <p className="text-xs text-muted-foreground">May {event.date}, 2026 · Ref: {event.ref}</p>
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <div className="flex flex-wrap gap-2 items-center">
            <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border', STATUS_BADGE[event.status])}>
              {event.status}
            </span>
            {event.incoterm && (
              <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-slate-100 dark:bg-slate-800">
                {event.incoterm}
              </span>
            )}
            <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border', EVENT_COLORS[event.type])}>
              {event.currency} {event.amount}
            </span>
          </div>

          <p className="text-muted-foreground">{event.details}</p>

          {event.blNo && (
            <div className="rounded-md bg-muted/40 p-2 text-xs">
              <span className="text-muted-foreground">B/L No: </span><span className="font-mono font-medium">{event.blNo}</span>
            </div>
          )}

          {sc && (
            <div className="rounded-md bg-muted/40 p-3 space-y-1">
              <p className="font-semibold text-xs uppercase tracking-wide text-muted-foreground">Incoterm Details</p>
              <p><span className="font-medium">{sc.incoterm}</span> — {sc.description}</p>
              <p className="text-xs text-muted-foreground">{sc.descriptionThai}</p>
              <p className="text-xs">Responsible: <span className="font-medium">{sc.responsibleParty}</span></p>
            </div>
          )}

          {(event.deposit !== undefined) && (
            <div className="rounded-md bg-muted/40 p-2 text-xs">
              <p className="font-semibold mb-1 text-muted-foreground uppercase tracking-wide">Payment Milestones</p>
              <div className="flex gap-4">
                <span>Deposit: <span className="font-bold">{event.deposit}%</span></span>
                <span>Balance: <span className="font-bold">{event.balance}%</span></span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export function FxSchedulePage() {
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<ScheduleEvent | null>(null);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  function eventsForDay(day: number): ScheduleEvent[] {
    return MAY_EVENTS.filter((e) => e.date === day);
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-[560px] w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Export/Import Schedule</h1>
        <p className="text-sm text-muted-foreground">Shipment, GR, and payment milestones — May 2026</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => alert('Navigate to April 2026')}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <h2 className="text-lg font-bold">May 2026</h2>
              <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => alert('Navigate to June 2026')}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex items-center gap-2">
              {/* Legend */}
              <div className="hidden sm:flex gap-3 text-xs mr-3">
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-green-400 inline-block" />Export</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-blue-400 inline-block" />Import</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-red-400 inline-block" />Payment</span>
              </div>
              <Button
                size="sm"
                variant={viewMode === 'calendar' ? 'default' : 'outline'}
                className="h-8 w-8 p-0"
                onClick={() => setViewMode('calendar')}
                title="Calendar view"
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant={viewMode === 'list' ? 'default' : 'outline'}
                className="h-8 w-8 p-0"
                onClick={() => setViewMode('list')}
                title="List view"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {viewMode === 'calendar' ? (
            <div>
              {/* Day headers */}
              <div className="grid grid-cols-7 border-b">
                {DAY_LABELS.map((d) => (
                  <div key={d} className="px-2 py-2 text-center text-xs font-semibold text-muted-foreground bg-muted/30">
                    {d}
                  </div>
                ))}
              </div>
              {/* Calendar rows */}
              {MAY_GRID.map((week, wi) => (
                <div key={wi} className="grid grid-cols-7 border-b last:border-b-0">
                  {week.map((day, di) => {
                    const events = day ? eventsForDay(day) : [];
                    const isToday = day === 26;
                    return (
                      <div
                        key={di}
                        className={cn(
                          'min-h-[90px] p-1.5 border-r last:border-r-0',
                          !day && 'bg-muted/20',
                          isToday && 'bg-primary/5 ring-1 ring-inset ring-primary/30'
                        )}
                      >
                        {day && (
                          <>
                            <div className={cn('text-xs font-medium mb-1 flex items-center justify-center w-6 h-6 rounded-full', isToday ? 'bg-primary text-primary-foreground' : 'text-foreground')}>
                              {day}
                            </div>
                            <div className="space-y-0.5">
                              {events.map((ev) => (
                                <button
                                  key={ev.id}
                                  onClick={() => setSelectedEvent(ev)}
                                  className={cn(
                                    'w-full text-left rounded px-1.5 py-0.5 text-xs font-medium border truncate hover:opacity-80 transition-opacity',
                                    EVENT_COLORS[ev.type]
                                  )}
                                  title={`${ev.emoji} ${ev.title} · ${ev.amount}`}
                                >
                                  <span className="mr-0.5">{ev.emoji}</span>
                                  <span className="hidden sm:inline">{ev.title.split(' ')[0]} </span>
                                  <span className="font-mono">{ev.amount}</span>
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            /* List view */
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="px-4 py-3 text-left font-medium">Date</th>
                    <th className="px-4 py-3 text-left font-medium">Type</th>
                    <th className="px-4 py-3 text-left font-medium">Event</th>
                    <th className="px-4 py-3 text-left font-medium">Reference</th>
                    <th className="px-4 py-3 text-left font-medium">Incoterm</th>
                    <th className="px-4 py-3 text-right font-medium">Amount</th>
                    <th className="px-4 py-3 text-center font-medium">Status</th>
                    <th className="px-4 py-3 text-center font-medium">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {MAY_EVENTS.sort((a, b) => a.date - b.date).map((ev) => (
                    <tr key={ev.id} className="border-b hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-2.5 font-mono text-xs">May {ev.date.toString().padStart(2, '0')}</td>
                      <td className="px-4 py-2.5">
                        <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border', EVENT_COLORS[ev.type])}>
                          {ev.emoji} {ev.type}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-medium">{ev.title}</td>
                      <td className="px-4 py-2.5 font-mono text-xs">{ev.ref}</td>
                      <td className="px-4 py-2.5 text-xs">{ev.incoterm ?? '—'}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold">{ev.amount}</td>
                      <td className="px-4 py-2.5 text-center">
                        <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', STATUS_BADGE[ev.status])}>
                          {ev.status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setSelectedEvent(ev)}>
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedEvent && <EventModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />}
    </div>
  );
}
