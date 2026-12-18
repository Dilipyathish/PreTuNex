import { useState } from 'react';
import { Eye, Search, Trash2, History } from 'lucide-react';
import type { GeneratedBill } from '../types/billing';
import { formatBillingMonth, formatMoney } from '../utils/billing';

interface HistoryViewProps {
  bills: GeneratedBill[];
  onViewBill: (bill: GeneratedBill) => void;
  onDeleteBill: (invoiceNumber: string) => void;
  onClearHistory: () => void;
  onGoToCalculator: () => void;
}

export function HistoryView({
  bills,
  onViewBill,
  onDeleteBill,
  onClearHistory,
  onGoToCalculator,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();
  const filteredBills = normalizedQuery
    ? bills.filter((bill) => {
        const monthText = formatBillingMonth(bill.billingMonth).toLowerCase();
        return (
          bill.consumerName.toLowerCase().includes(normalizedQuery) ||
          bill.consumerId.toLowerCase().includes(normalizedQuery) ||
          bill.meterNumber.toLowerCase().includes(normalizedQuery) ||
          bill.invoiceNumber.toLowerCase().includes(normalizedQuery) ||
          monthText.includes(normalizedQuery)
        );
      })
    : bills;

  return (
    <section aria-labelledby="history-heading" className="mx-auto max-w-[1120px] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="history-heading" className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Bill History
          </h1>
          <p className="mt-1 text-sm text-[#526071]">
            {bills.length === 0
              ? 'Generated bills are saved locally in this browser for quick lookup and reprinting.'
              : `${bills.length} saved ${bills.length === 1 ? 'statement' : 'statements'} · Stored locally in browser`}
          </p>
        </div>

        {bills.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-[#D5DBE3] bg-white px-4 py-2 text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEF2F2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]/30"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear History
          </button>
        )}
      </div>

      {bills.length === 0 ? (
        <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#475569]">
            <History className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-[#0F172A]">No Saved Bills Yet</h2>
          <p className="mt-2 max-w-sm text-sm text-[#526071]">
            Generate a bill in the Calculator to keep a searchable ledger of consumer receipts.
          </p>
          <button
            type="button"
            onClick={onGoToCalculator}
            className="mt-6 inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#1D4ED8] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40"
          >
            Open Calculator
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E2E6EC] bg-white">
          <div className="border-b border-[#E8ECF2] p-4 sm:px-6">
            <div className="relative max-w-sm">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <label htmlFor="history-search" className="sr-only">
                Search saved bills
              </label>
              <input
                id="history-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, ID, meter, or month..."
                className="w-full rounded-lg border border-[#D5DBE3] bg-white py-2 pr-3 pl-9 text-sm text-[#0F172A] placeholder:text-[#8A97A8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
          </div>

          {filteredBills.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#526071]">
              No bills matched &ldquo;{query}&rdquo;. Clear the search filter to see all saved statements.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E6EC] bg-[#FAFBFD] text-xs font-medium text-[#64748B]">
                    <th className="py-3 pr-3 pl-6 font-medium">Consumer</th>
                    <th className="py-3 px-3 font-medium">Meter / Invoice</th>
                    <th className="py-3 px-3 font-medium">Month</th>
                    <th className="py-3 px-3 text-right font-medium">Units</th>
                    <th className="py-3 px-3 text-right font-medium">Total</th>
                    <th className="py-3 pr-6 pl-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F5]">
                  {filteredBills.map((bill) => (
                    <tr key={bill.invoiceNumber} className="h-[52px] hover:bg-[#FAFBFD]">
                      <td className="py-2.5 pr-3 pl-6">
                        <div className="font-semibold text-[#0F172A]">{bill.consumerName}</div>
                        <div className="font-mono text-xs text-[#64748B] tabular-nums">
                          {bill.consumerId} · {bill.categoryName}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-[#334155] tabular-nums">
                        <div>{bill.meterNumber}</div>
                        <div className="text-[#64748B]">{bill.invoiceNumber}</div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#334155] whitespace-nowrap">
                        {formatBillingMonth(bill.billingMonth)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-[#0F172A] tabular-nums">
                        {bill.calculation.unitsConsumed.toLocaleString('en-US')} kWh
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                        {formatMoney(bill.calculation.totalAmount, bill.currency)}
                      </td>
                      <td className="py-2.5 pr-6 pl-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewBill(bill)}
                            aria-label={`View receipt for ${bill.consumerName}`}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[#D5DBE3] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F1F5F9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/30"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteBill(bill.invoiceNumber)}
                            aria-label={`Delete bill ${bill.invoiceNumber} for ${bill.consumerName}`}
                            className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-md border border-transparent text-[#64748B] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]/30"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
