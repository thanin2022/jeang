'use client';

import { useState, useMemo } from 'react';
import { useMockData } from '@/contexts/mock-data-context';
import { VENDORS } from '@/lib/mock/mockVendors';
import { CUSTOMERS } from '@/lib/mock/mockCustomers';
import { GL_ACCOUNTS } from '@/lib/mock/mockGLAccounts';
import type { Contract, ContractType, ContractStatus, PaymentSchedule } from '@/lib/mock/mockContracts';

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatTHB(amount: number, currency: string): string {
  if (currency === 'USD') return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 0 })}`;
  if (currency === 'EUR') return `€${amount.toLocaleString('en-US', { minimumFractionDigits: 0 })}`;
  return `฿${amount.toLocaleString('th-TH', { minimumFractionDigits: 0 })}`;
}

const PAGE_SIZE = 10;

// All partners combined for the partner select
const ALL_PARTNERS = [
  ...VENDORS.map((v) => ({ code: v.code, name: v.name, type: 'vendor' as const })),
  ...CUSTOMERS.map((c) => ({ code: c.code, name: c.name, type: 'customer' as const })),
];

// ── Sub-components ────────────────────────────────────────────────────────────

function TypeBadge({ type }: { type: ContractType }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
        type === 'INCOME'
          ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
          : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
      }`}
    >
      {type}
    </span>
  );
}

function StatusBadge({ status }: { status: ContractStatus }) {
  const map: Record<ContractStatus, string> = {
    ACTIVE: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
    INACTIVE: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
    EXPIRED: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${map[status]}`}>
      {status}
    </span>
  );
}

// ── Modal Form ────────────────────────────────────────────────────────────────

type FormState = Omit<Contract, 'contractNo'>;

const EMPTY_FORM: FormState = {
  reference: '',
  partnerCode: '',
  partnerName: '',
  type: 'EXPENSE',
  glAccount: '',
  startDate: '',
  endDate: null,
  paymentTerm: 'Z030',
  paymentSchedule: 'MONTHLY',
  paymentDayOfMonth: 25,
  monthlyAmount: 0,
  currency: 'THB',
  status: 'ACTIVE',
  notes: '',
};

function ContractFormModal({
  initial,
  onSave,
  onClose,
}: {
  initial: (FormState & { contractNo?: string }) | null;
  onSave: (data: FormState, contractNo?: string) => void;
  onClose: () => void;
}) {
  const isEdit = !!initial?.contractNo;
  const [form, setForm] = useState<FormState>(initial ?? EMPTY_FORM);
  const [partnerSearch, setPartnerSearch] = useState(initial?.partnerName ?? '');
  const [showPartnerList, setShowPartnerList] = useState(false);

  const filteredPartners = useMemo(() => {
    if (!partnerSearch || partnerSearch.length < 2) return [];
    const q = partnerSearch.toLowerCase();
    return ALL_PARTNERS.filter(
      (p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q),
    ).slice(0, 8);
  }, [partnerSearch]);

  function set<K extends keyof FormState>(key: K, val: FormState[K]) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  function handlePartnerSelect(p: { code: string; name: string }) {
    set('partnerCode', p.code);
    set('partnerName', p.name);
    setPartnerSearch(p.name);
    setShowPartnerList(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave(form, initial?.contractNo);
  }

  const labelClass = 'block text-xs font-medium text-muted-foreground mb-1';
  const inputClass =
    'w-full rounded-md border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring';
  const selectClass = inputClass;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border bg-card p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{isEdit ? 'Edit Contract' : 'New Contract'}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-accent"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
          {/* Reference */}
          <div className="col-span-2 sm:col-span-1">
            <label className={labelClass}>Reference / Contract ID</label>
            <input
              className={inputClass}
              value={form.reference}
              onChange={(e) => set('reference', e.target.value)}
              placeholder="e.g. BBL-TR-2026"
              required
            />
          </div>

          {/* Type */}
          <div className="col-span-2 sm:col-span-1">
            <label className={labelClass}>Type</label>
            <select
              className={selectClass}
              value={form.type}
              onChange={(e) => set('type', e.target.value as ContractType)}
              required
            >
              <option value="INCOME">INCOME</option>
              <option value="EXPENSE">EXPENSE</option>
            </select>
          </div>

          {/* Partner */}
          <div className="relative col-span-2">
            <label className={labelClass}>Partner (Vendor / Customer)</label>
            <input
              className={inputClass}
              value={partnerSearch}
              onChange={(e) => {
                setPartnerSearch(e.target.value);
                setShowPartnerList(true);
                set('partnerName', e.target.value);
                set('partnerCode', '');
              }}
              onFocus={() => setShowPartnerList(true)}
              placeholder="Search partner name or code..."
              required
            />
            {showPartnerList && filteredPartners.length > 0 && (
              <ul className="absolute z-10 mt-1 w-full rounded-md border bg-popover shadow-lg">
                {filteredPartners.map((p) => (
                  <li
                    key={p.code}
                    className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-accent"
                    onMouseDown={() => handlePartnerSelect(p)}
                  >
                    <span className="font-mono text-[10px] text-muted-foreground">{p.code}</span>
                    <span>{p.name}</span>
                    <span className="ml-auto text-[10px] text-muted-foreground">{p.type}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* GL Account */}
          <div className="col-span-2 sm:col-span-1">
            <label className={labelClass}>GL Account</label>
            <select
              className={selectClass}
              value={form.glAccount}
              onChange={(e) => set('glAccount', e.target.value)}
              required
            >
              <option value="">— Select GL —</option>
              {GL_ACCOUNTS.map((gl) => (
                <option key={gl.glAccount} value={gl.glAccount}>
                  {gl.glAccount} — {gl.description}
                </option>
              ))}
            </select>
          </div>

          {/* Payment Term */}
          <div className="col-span-2 sm:col-span-1">
            <label className={labelClass}>Payment Term</label>
            <select
              className={selectClass}
              value={form.paymentTerm}
              onChange={(e) => set('paymentTerm', e.target.value)}
            >
              <option value="Z000">Z000 — Immediate</option>
              <option value="Z030">Z030 — Net 30 days</option>
              <option value="Z045">Z045 — Net 45 days</option>
              <option value="Z060">Z060 — Net 60 days</option>
              <option value="N030">N030 — Net 30 days</option>
              <option value="V030">V030 — 30 days net</option>
              <option value="V060">V060 — 60 days net</option>
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className={labelClass}>Start Date</label>
            <input
              type="date"
              className={inputClass}
              value={form.startDate}
              onChange={(e) => set('startDate', e.target.value)}
              required
            />
          </div>

          {/* End Date */}
          <div>
            <label className={labelClass}>End Date (optional)</label>
            <input
              type="date"
              className={inputClass}
              value={form.endDate ?? ''}
              onChange={(e) => set('endDate', e.target.value || null)}
            />
          </div>

          {/* Payment Schedule */}
          <div>
            <label className={labelClass}>Payment Schedule</label>
            <select
              className={selectClass}
              value={form.paymentSchedule}
              onChange={(e) => set('paymentSchedule', e.target.value as PaymentSchedule)}
            >
              <option value="MONTHLY">Monthly</option>
              <option value="QUARTERLY">Quarterly</option>
              <option value="ANNUAL">Annual</option>
              <option value="ONE_TIME">One-time</option>
            </select>
          </div>

          {/* Payment Day */}
          <div>
            <label className={labelClass}>Payment Day of Month</label>
            <input
              type="number"
              min={1}
              max={31}
              className={inputClass}
              value={form.paymentDayOfMonth}
              onChange={(e) => set('paymentDayOfMonth', parseInt(e.target.value, 10) || 1)}
              required
            />
          </div>

          {/* Monthly Amount */}
          <div>
            <label className={labelClass}>Monthly Amount</label>
            <input
              type="number"
              min={0}
              step={0.01}
              className={inputClass}
              value={form.monthlyAmount}
              onChange={(e) => set('monthlyAmount', parseFloat(e.target.value) || 0)}
              required
            />
          </div>

          {/* Currency */}
          <div>
            <label className={labelClass}>Currency</label>
            <select
              className={selectClass}
              value={form.currency}
              onChange={(e) => set('currency', e.target.value as 'THB' | 'USD' | 'EUR')}
            >
              <option value="THB">THB</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>
          </div>

          {/* Status */}
          <div>
            <label className={labelClass}>Status</label>
            <select
              className={selectClass}
              value={form.status}
              onChange={(e) => set('status', e.target.value as ContractStatus)}
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="EXPIRED">EXPIRED</option>
            </select>
          </div>

          {/* Notes */}
          <div className="col-span-2">
            <label className={labelClass}>Notes (optional)</label>
            <textarea
              className={`${inputClass} h-20 resize-none`}
              value={form.notes ?? ''}
              onChange={(e) => set('notes', e.target.value)}
              placeholder="Additional notes..."
            />
          </div>

          {/* Actions */}
          <div className="col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-accent"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              {isEdit ? 'Save Changes' : 'Create Contract'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Deactivate confirmation ────────────────────────────────────────────────────

function DeactivateModal({
  contract,
  onConfirm,
  onClose,
}: {
  contract: Contract;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-lg border bg-card p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-2 text-base font-bold">Deactivate Contract</h2>
        <p className="text-sm text-muted-foreground">
          Set <span className="font-mono font-medium text-foreground">{contract.contractNo}</span> to{' '}
          <strong>INACTIVE</strong>? This cannot be undone automatically — you can re-activate via
          the Edit form.
        </p>
        <p className="mt-1 text-sm font-medium text-foreground">{contract.partnerName}</p>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-accent"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90"
          >
            Deactivate
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main ContractMaster ───────────────────────────────────────────────────────

export function ContractMaster() {
  const { contracts, addContract, updateContract, deactivateContract } = useMockData();

  // Filters
  const [typeFilter, setTypeFilter] = useState<'all' | ContractType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ContractStatus>('all');
  const [currencyFilter, setCurrencyFilter] = useState<'all' | 'THB' | 'USD' | 'EUR'>('all');
  const [search, setSearch] = useState('');

  // Pagination
  const [page, setPage] = useState(1);

  // Modal state
  const [formTarget, setFormTarget] = useState<(FormState & { contractNo?: string }) | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<Contract | null>(null);

  // Filtered list
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return contracts.filter((c) => {
      if (typeFilter !== 'all' && c.type !== typeFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (currencyFilter !== 'all' && c.currency !== currencyFilter) return false;
      if (q && !(
        c.contractNo.toLowerCase().includes(q) ||
        c.partnerName.toLowerCase().includes(q) ||
        c.reference.toLowerCase().includes(q)
      )) return false;
      return true;
    });
  }, [contracts, typeFilter, statusFilter, currencyFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Summary totals (ACTIVE contracts only)
  const activeContracts = contracts.filter((c) => c.status === 'ACTIVE');
  const totalMonthlyExpense = activeContracts
    .filter((c) => c.type === 'EXPENSE' && c.currency === 'THB')
    .reduce((s, c) => s + c.monthlyAmount, 0);
  const totalMonthlyIncome = activeContracts
    .filter((c) => c.type === 'INCOME' && c.currency === 'THB')
    .reduce((s, c) => s + c.monthlyAmount, 0);

  function handleSave(data: FormState, contractNo?: string) {
    if (contractNo) {
      updateContract(contractNo, data);
    } else {
      addContract(data);
    }
    setFormTarget(null);
  }

  function handleDeactivate() {
    if (deactivateTarget) {
      deactivateContract(deactivateTarget.contractNo);
      setDeactivateTarget(null);
    }
  }

  const thClass = 'px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';
  const tdClass = 'px-3 py-2 text-sm align-middle';

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Contract Master</h1>
          <p className="text-sm text-muted-foreground">Manage recurring income and expense contracts</p>
        </div>
        <button
          type="button"
          onClick={() => setFormTarget(EMPTY_FORM)}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          + New Contract
        </button>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border bg-card px-4 py-3">
          <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Total Contracts</p>
          <p className="mt-1 text-2xl font-bold">{contracts.length}</p>
          <p className="text-[11px] text-muted-foreground">{activeContracts.length} active</p>
        </div>
        <div className="rounded-lg border bg-card px-4 py-3">
          <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Monthly Expense (THB)</p>
          <p className="mt-1 text-2xl font-bold text-red-600 dark:text-red-400">
            {formatTHB(totalMonthlyExpense, 'THB')}
          </p>
          <p className="text-[11px] text-muted-foreground">Active EXPENSE contracts</p>
        </div>
        <div className="rounded-lg border bg-card px-4 py-3">
          <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Monthly Income (THB)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatTHB(totalMonthlyIncome, 'THB')}
          </p>
          <p className="text-[11px] text-muted-foreground">Active INCOME contracts</p>
        </div>
        <div className="rounded-lg border bg-card px-4 py-3">
          <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Net Monthly (THB)</p>
          <p className={`mt-1 text-2xl font-bold ${totalMonthlyIncome - totalMonthlyExpense >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            {formatTHB(totalMonthlyIncome - totalMonthlyExpense, 'THB')}
          </p>
          <p className="text-[11px] text-muted-foreground">Income − Expense</p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="rounded-md border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring w-48"
          placeholder="Search contract, partner..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <select
          className="rounded-md border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value as typeof typeFilter); setPage(1); }}
        >
          <option value="all">All Types</option>
          <option value="INCOME">INCOME</option>
          <option value="EXPENSE">EXPENSE</option>
        </select>
        <select
          className="rounded-md border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value as typeof statusFilter); setPage(1); }}
        >
          <option value="all">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
          <option value="EXPIRED">EXPIRED</option>
        </select>
        <select
          className="rounded-md border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          value={currencyFilter}
          onChange={(e) => { setCurrencyFilter(e.target.value as typeof currencyFilter); setPage(1); }}
        >
          <option value="all">All Currencies</option>
          <option value="THB">THB</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
        </select>
        <span className="ml-auto text-sm text-muted-foreground">
          {filtered.length} result{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[800px]">
          <thead className="border-b bg-muted/40">
            <tr>
              <th className={thClass}>Contract No</th>
              <th className={thClass}>Type</th>
              <th className={thClass}>Partner</th>
              <th className={thClass}>Reference</th>
              <th className={`${thClass} text-right`}>Monthly Amt</th>
              <th className={thClass}>Ccy</th>
              <th className={thClass}>Schedule</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} text-center`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-sm text-muted-foreground">
                  No contracts match the current filters.
                </td>
              </tr>
            ) : (
              pageRows.map((c) => (
                <tr key={c.contractNo} className="hover:bg-muted/20 transition-colors">
                  <td className={tdClass}>
                    <span className="font-mono text-xs">{c.contractNo}</span>
                  </td>
                  <td className={tdClass}>
                    <TypeBadge type={c.type} />
                  </td>
                  <td className={tdClass}>
                    <div className="max-w-[180px]">
                      <div className="truncate font-medium">{c.partnerName}</div>
                      <div className="font-mono text-[10px] text-muted-foreground">{c.partnerCode}</div>
                    </div>
                  </td>
                  <td className={tdClass}>
                    <span className="font-mono text-xs text-muted-foreground">{c.reference}</span>
                  </td>
                  <td className={`${tdClass} text-right font-mono`}>
                    {formatTHB(c.monthlyAmount, c.currency)}
                  </td>
                  <td className={tdClass}>
                    <span className="text-xs font-medium">{c.currency}</span>
                  </td>
                  <td className={tdClass}>
                    <span className="text-xs">{c.paymentSchedule}</span>
                  </td>
                  <td className={tdClass}>
                    <StatusBadge status={c.status} />
                  </td>
                  <td className={`${tdClass} text-center`}>
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setFormTarget({
                            contractNo: c.contractNo,
                            reference: c.reference,
                            partnerCode: c.partnerCode,
                            partnerName: c.partnerName,
                            type: c.type,
                            glAccount: c.glAccount,
                            startDate: c.startDate,
                            endDate: c.endDate,
                            paymentTerm: c.paymentTerm,
                            paymentSchedule: c.paymentSchedule,
                            paymentDayOfMonth: c.paymentDayOfMonth,
                            monthlyAmount: c.monthlyAmount,
                            currency: c.currency,
                            status: c.status,
                            notes: c.notes,
                          })
                        }
                        className="rounded px-2 py-1 text-[11px] font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20"
                      >
                        Edit
                      </button>
                      {c.status === 'ACTIVE' && (
                        <button
                          type="button"
                          onClick={() => setDeactivateTarget(c)}
                          className="rounded px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                          Deactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Page {safePage} of {totalPages} &mdash; {filtered.length} rows
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="rounded border px-3 py-1.5 text-xs disabled:opacity-40 hover:bg-accent"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
              .map((p, idx, arr) => (
                <>
                  {idx > 0 && arr[idx - 1] !== p - 1 && (
                    <span key={`ellipsis-${p}`} className="px-2 py-1.5 text-xs text-muted-foreground">…</span>
                  )}
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`rounded border px-3 py-1.5 text-xs ${
                      p === safePage
                        ? 'bg-primary text-primary-foreground'
                        : 'hover:bg-accent'
                    }`}
                  >
                    {p}
                  </button>
                </>
              ))}
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="rounded border px-3 py-1.5 text-xs disabled:opacity-40 hover:bg-accent"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {formTarget !== null && (
        <ContractFormModal
          initial={formTarget}
          onSave={handleSave}
          onClose={() => setFormTarget(null)}
        />
      )}
      {deactivateTarget && (
        <DeactivateModal
          contract={deactivateTarget}
          onConfirm={handleDeactivate}
          onClose={() => setDeactivateTarget(null)}
        />
      )}
    </div>
  );
}
