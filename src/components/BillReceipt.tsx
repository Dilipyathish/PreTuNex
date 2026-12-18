import { ReceiptText } from 'lucide-react';
import type { GeneratedBill } from '../types/billing';
import { formatBillingMonth, formatDisplayDate, formatMoney } from '../utils/billing';

interface BillReceiptProps {
  bill: GeneratedBill | null;
  onLoadSample: () => void;
}

const SLAB_BAR_COLORS = ['#93C5FD', '#3B82F6', '#1D4ED8', '#0F172A'];

function InvoiceBarcode({ value }: { value: string }) {
  const bars: number[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    bars.push((code % 3) + 1);
    bars.push(((code >> 2) % 2) + 1);
  }
  let x = 0;
  const rects = bars.map((w, idx) => {
    const rectX = x;
    const width = w * 1.4;
    x += width + 1.8;
    return idx % 2 === 0 ? { x: rectX, w: width } : null;
  }).filter(Boolean) as { x: number; w: number }[];

  return (
    <svg
      width={Math.max(120, Math.ceil(x))}
      height="30"
      viewBox={`0 0 ${Math.max(120, Math.ceil(x))} 30`}
      aria-hidden="true"
      className="h-7 w-auto text-[#0F172A]"
    >
      {rects.map((bar, idx) => (
        <rect key={idx} x={bar.x} y={0} width={bar.w} height={30} fill="currentColor" />
      ))}
    </svg>
  );
}

export function BillReceipt({ bill, onLoadSample }: BillReceiptProps) {
  if (!bill) {
    return (
      <section
        aria-label="Bill receipt preview"
        className="flex min-h-[520px] flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center"
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#475569]">
          <ReceiptText className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold text-[#0F172A]">No Bill Generated</h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#526071]">
          Complete the consumer details and meter readings on the left, then select Generate Bill to view and print the itemized receipt.
        </p>
        <button
          type="button"
          onClick={onLoadSample}
          className="mt-6 inline-flex min-h-[40px] items-center justify-center rounded-lg border border-[#D5DBE3] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/30"
        >
          Fill Sample Reading
        </button>
      </section>
    );
  }

  const { calculation, currency } = bill;
  const maxBarUnits = Math.max(calculation.unitsConsumed, 1);

  return (
    <section aria-labelledby="receipt-heading" className="print-only-container">
      <article className="receipt-sheet rounded-xl border border-[#E2E6EC] bg-white">
        <header className="border-b border-[#E2E6EC] px-6 py-4 sm:px-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-xs font-medium text-[#526071]">
              PreTuNex Utility Statement · {bill.categoryName}
            </p>
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              {bill.invoiceNumber}
            </span>
          </div>
          <h2 id="receipt-heading" className="mt-1 text-xl font-bold tracking-tight text-[#0F172A]">
            Electricity Bill Receipt
          </h2>
          <p className="mt-0.5 font-mono text-xs text-[#526071] tabular-nums">
            Issued {formatDisplayDate(bill.issuedAt)} · Due {formatDisplayDate(bill.dueDate)}
          </p>
        </header>

        <div className="grid grid-cols-2 gap-x-6 gap-y-3 border-b border-[#E2E6EC] bg-[#FAFBFD] px-6 py-3.5 sm:grid-cols-4 sm:px-7">
          <div>
            <dt className="text-xs text-[#64748B]">Consumer Name</dt>
            <dd className="mt-0.5 text-sm font-semibold text-[#0F172A]">{bill.consumerName}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748B]">Consumer ID</dt>
            <dd className="mt-0.5 font-mono text-sm font-medium text-[#0F172A] tabular-nums">
              {bill.consumerId}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748B]">Meter Number</dt>
            <dd className="mt-0.5 font-mono text-sm font-medium text-[#0F172A] tabular-nums">
              {bill.meterNumber}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748B]">Billing Month</dt>
            <dd className="mt-0.5 text-sm font-medium text-[#0F172A]">
              {formatBillingMonth(bill.billingMonth)}
            </dd>
          </div>
        </div>

        <div className="grid grid-cols-3 divide-x divide-[#E8ECF2] border-b border-[#E2E6EC] px-6 py-3 sm:px-7">
          <div className="pr-4">
            <span className="block text-xs text-[#64748B]">Previous</span>
            <span className="mt-0.5 block font-mono text-base font-semibold text-[#0F172A] tabular-nums">
              {bill.previousReading.toLocaleString('en-US')} <span className="text-xs font-normal text-[#64748B]">kWh</span>
            </span>
          </div>
          <div className="px-4">
            <span className="block text-xs text-[#64748B]">Current</span>
            <span className="mt-0.5 block font-mono text-base font-semibold text-[#0F172A] tabular-nums">
              {bill.currentReading.toLocaleString('en-US')} <span className="text-xs font-normal text-[#64748B]">kWh</span>
            </span>
          </div>
          <div className="pl-4">
            <span className="block text-xs text-[#64748B]">Units Consumed</span>
            <span className="mt-0.5 block font-mono text-base font-semibold text-[#1D4ED8] tabular-nums">
              {calculation.unitsConsumed.toLocaleString('en-US')} <span className="text-xs font-normal text-[#526071]">kWh</span>
            </span>
          </div>
        </div>

        <div className="px-6 pt-3.5 pb-1.5 sm:px-7">
          <div className="mb-1.5 flex items-center justify-between text-xs text-[#526071]">
            <span className="font-medium text-[#334155]">Slab Usage Distribution</span>
            <span className="font-mono tabular-nums">
              Avg {formatMoney(calculation.effectiveRate, currency)} / kWh
            </span>
          </div>
          <div
            role="img"
            aria-label={`Consumption distribution across tariff slabs totaling ${calculation.unitsConsumed} kWh`}
            className="flex h-2 w-full overflow-hidden rounded-full bg-[#EEF1F5]"
          >
            {calculation.unitsConsumed > 0 &&
              calculation.slabBreakdown.map((line, index) => {
                if (line.units <= 0) return null;
                const widthPct = (line.units / maxBarUnits) * 100;
                return (
                  <div
                    key={line.slabId}
                    title={`${line.label}: ${line.units} kWh`}
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: SLAB_BAR_COLORS[index % SLAB_BAR_COLORS.length],
                    }}
                    className="h-full transition-all"
                  />
                );
              })}
          </div>
        </div>

        <div className="overflow-x-auto px-6 py-2.5 sm:px-7">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E6EC] text-xs font-medium text-[#64748B]">
                <th className="py-2 pr-3 font-medium">Tariff Slab</th>
                <th className="py-2 px-3 font-medium">Range</th>
                <th className="py-2 px-3 text-right font-medium">Units</th>
                <th className="py-2 px-3 text-right font-medium">Rate</th>
                <th className="py-2 pl-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F5]">
              {calculation.slabBreakdown.map((line, index) => (
                <tr key={line.slabId} className="h-[34px] hover:bg-[#FAFBFD]">
                  <td className="py-1.5 pr-3 font-medium text-[#0F172A]">
                    <span className="inline-flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="inline-block h-2 w-2 shrink-0 rounded-xs"
                        style={{
                          backgroundColor:
                            line.units > 0
                              ? SLAB_BAR_COLORS[index % SLAB_BAR_COLORS.length]
                              : '#E2E8F0',
                        }}
                      />
                      {line.label}
                    </span>
                  </td>
                  <td className="py-1.5 px-3 font-mono text-xs text-[#526071] whitespace-nowrap tabular-nums">
                    {line.rangeText}
                  </td>
                  <td className="py-1.5 px-3 text-right font-mono text-xs text-[#0F172A] tabular-nums">
                    {line.units.toFixed(2)}
                  </td>
                  <td className="py-1.5 px-3 text-right font-mono text-xs text-[#526071] tabular-nums">
                    {formatMoney(line.ratePerUnit, currency)}
                  </td>
                  <td
                    className={`py-1.5 pl-3 text-right font-mono text-xs font-medium tabular-nums ${
                      line.amount > 0 ? 'text-[#0F172A]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {formatMoney(line.amount, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#E2E6EC] px-6 py-3.5 sm:px-7">
          <dl className="ml-auto max-w-xs space-y-1.5 text-sm">
            <div className="flex items-center justify-between text-[#334155]">
              <dt>Energy Charge</dt>
              <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                {formatMoney(calculation.energyCharge, currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between text-[#334155]">
              <dt>Fixed Meter Charge</dt>
              <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                {formatMoney(calculation.fixedCharge, currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-[#EEF1F5] pt-1.5 text-[#334155]">
              <dt>Taxable Subtotal</dt>
              <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                {formatMoney(calculation.subtotal, currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between text-[#334155]">
              <dt>Electricity Duty / Tax ({calculation.taxRatePercent}%)</dt>
              <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                {formatMoney(calculation.taxAmount, currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <dt>Round Off</dt>
              <dd className="font-mono tabular-nums">
                {calculation.roundOff >= 0 ? '+' : ''}
                {formatMoney(calculation.roundOff, currency)}
              </dd>
            </div>
          </dl>

          <div className="mt-3.5 flex flex-wrap items-baseline justify-between gap-4 border-t border-[#0F172A] pt-3">
            <div>
              <span className="block text-sm font-semibold text-[#0F172A]">Total Amount Payable</span>
              <span className="text-xs text-[#64748B]">
                Pay on or before {formatDisplayDate(bill.dueDate)}
              </span>
            </div>
            <span
              data-testid="receipt-total"
              className="font-mono text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums"
            >
              {formatMoney(calculation.totalAmount, currency)}
            </span>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-4 rounded-b-xl border-t border-[#E8ECF2] bg-[#FAFBFD] px-6 py-3 sm:px-7">
          <div className="flex items-center gap-3">
            <InvoiceBarcode value={bill.invoiceNumber} />
            <div className="text-xs text-[#64748B]">
              <p className="font-mono font-medium text-[#334155]">{bill.invoiceNumber}</p>
              <p>Computer-generated statement</p>
            </div>
          </div>
          <div className="hidden text-right text-xs text-[#64748B] print:block">
            <div className="mb-1 h-6 w-36 border-b border-[#94A3B8]" />
            <span>Authorized Signatory</span>
          </div>
        </footer>
      </article>
    </section>
  );
}
