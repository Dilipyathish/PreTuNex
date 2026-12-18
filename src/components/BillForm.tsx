import { RotateCcw, FileCheck2 } from 'lucide-react';
import type {
  BillFormValues,
  BillValidationErrors,
  CurrencyCode,
  TariffCategory,
  TariffConfig,
} from '../types/billing';
import { computeUnitsPreview, formatMoney } from '../utils/billing';

interface BillFormProps {
  values: BillFormValues;
  errors: BillValidationErrors;
  tariff: TariffConfig;
  currency: CurrencyCode;
  onChange: <K extends keyof BillFormValues>(field: K, value: BillFormValues[K]) => void;
  onGenerate: () => void;
  onClear: () => void;
  onLoadSample: () => void;
  hasActiveBill: boolean;
}

const CATEGORIES: { id: TariffCategory; label: string }[] = [
  { id: 'domestic', label: 'Domestic' },
  { id: 'commercial', label: 'Commercial' },
  { id: 'industrial', label: 'Industrial' },
];

export function BillForm({
  values,
  errors,
  tariff,
  currency,
  onChange,
  onGenerate,
  onClear,
  onLoadSample,
  hasActiveBill,
}: BillFormProps) {
  const preview = computeUnitsPreview(values.previousReading, values.currentReading);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate();
  };

  const inputBaseClass = (hasError: boolean) =>
    `w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#8A97A8] transition-colors focus:outline-none focus:ring-2 ${
      hasError
        ? 'border-[#B91C1C] focus:border-[#B91C1C] focus:ring-[#B91C1C]/20'
        : 'border-[#D5DBE3] hover:border-[#94A3B8] focus:border-[#1D4ED8] focus:ring-[#1D4ED8]/20'
    }`;

  return (
    <section
      aria-labelledby="billing-form-heading"
      className="no-print rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-7"
    >
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 id="billing-form-heading" className="text-xl font-bold tracking-tight text-[#0F172A]">
            Meter Entry
          </h1>
          <p className="mt-1 text-sm text-[#526071]">
            Enter consumer details and meter readings to compute slab charges.
          </p>
        </div>
        {!hasActiveBill && (
          <button
            type="button"
            onClick={onLoadSample}
            className="shrink-0 whitespace-nowrap text-xs font-medium text-[#1D4ED8] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 rounded px-1 py-0.5"
          >
            Load sample
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <span className="mb-2 block text-xs font-medium text-[#475569]">
            Connection Category
          </span>
          <div
            role="radiogroup"
            aria-label="Connection category"
            className="grid grid-cols-3 gap-1 rounded-lg bg-[#F1F3F6] p-1"
          >
            {CATEGORIES.map((cat) => {
              const active = values.category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChange('category', cat.id)}
                  className={`min-h-[38px] whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 ${
                    active
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#526071] hover:text-[#0F172A]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-[#64748B] tabular-nums">
            Fixed charge {formatMoney(tariff.fixedCharge, currency)} · Tax {tariff.taxRatePercent}% · Due in {tariff.dueDays} days
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="consumer-name" className="mb-1.5 block text-xs font-medium text-[#334155]">
              Consumer Name
            </label>
            <input
              id="consumer-name"
              type="text"
              value={values.consumerName}
              onChange={(e) => onChange('consumerName', e.target.value)}
              placeholder="e.g. Priya Nair"
              autoComplete="name"
              aria-invalid={Boolean(errors.consumerName)}
              aria-describedby={errors.consumerName ? 'consumer-name-error' : undefined}
              className={inputBaseClass(Boolean(errors.consumerName))}
            />
            {errors.consumerName && (
              <p id="consumer-name-error" role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                {errors.consumerName}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="consumer-id" className="mb-1.5 block text-xs font-medium text-[#334155]">
              Consumer ID
            </label>
            <input
              id="consumer-id"
              type="text"
              value={values.consumerId}
              onChange={(e) => onChange('consumerId', e.target.value)}
              placeholder="e.g. VL-2026-4819"
              aria-invalid={Boolean(errors.consumerId)}
              aria-describedby={errors.consumerId ? 'consumer-id-error' : undefined}
              className={`${inputBaseClass(Boolean(errors.consumerId))} font-mono tabular-nums`}
            />
            {errors.consumerId && (
              <p id="consumer-id-error" role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                {errors.consumerId}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="meter-number" className="mb-1.5 block text-xs font-medium text-[#334155]">
              Meter Number
            </label>
            <input
              id="meter-number"
              type="text"
              value={values.meterNumber}
              onChange={(e) => onChange('meterNumber', e.target.value)}
              placeholder="e.g. MTR-88412-B"
              aria-invalid={Boolean(errors.meterNumber)}
              aria-describedby={errors.meterNumber ? 'meter-number-error' : undefined}
              className={`${inputBaseClass(Boolean(errors.meterNumber))} font-mono tabular-nums`}
            />
            {errors.meterNumber && (
              <p id="meter-number-error" role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                {errors.meterNumber}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="billing-month" className="mb-1.5 block text-xs font-medium text-[#334155]">
              Billing Month
            </label>
            <input
              id="billing-month"
              type="month"
              value={values.billingMonth}
              onChange={(e) => onChange('billingMonth', e.target.value)}
              aria-invalid={Boolean(errors.billingMonth)}
              aria-describedby={errors.billingMonth ? 'billing-month-error' : undefined}
              className={`${inputBaseClass(Boolean(errors.billingMonth))} tabular-nums`}
            />
            {errors.billingMonth && (
              <p id="billing-month-error" role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                {errors.billingMonth}
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-[#E8ECF2] pt-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="previous-reading" className="mb-1.5 block text-xs font-medium text-[#334155]">
                Previous Reading (kWh)
              </label>
              <input
                id="previous-reading"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={values.previousReading}
                onChange={(e) => onChange('previousReading', e.target.value)}
                placeholder="0"
                aria-invalid={Boolean(errors.previousReading)}
                aria-describedby={errors.previousReading ? 'previous-reading-error' : undefined}
                className={`${inputBaseClass(Boolean(errors.previousReading))} font-mono tabular-nums`}
              />
              {errors.previousReading && (
                <p id="previous-reading-error" role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                  {errors.previousReading}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="current-reading" className="mb-1.5 block text-xs font-medium text-[#334155]">
                Current Reading (kWh)
              </label>
              <input
                id="current-reading"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={values.currentReading}
                onChange={(e) => onChange('currentReading', e.target.value)}
                placeholder="0"
                aria-invalid={Boolean(errors.currentReading)}
                aria-describedby={errors.currentReading ? 'current-reading-error' : undefined}
                className={`${inputBaseClass(Boolean(errors.currentReading))} font-mono tabular-nums`}
              />
              {errors.currentReading && (
                <p id="current-reading-error" role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                  {errors.currentReading}
                </p>
              )}
            </div>
          </div>

          <div
            data-testid="meter-preview"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#0F172A] px-4 py-3.5 text-white"
          >
            <div>
              <span className="block text-xs font-medium text-[#CBD5E1]">
                Automatic Unit Consumption
              </span>
              <span className="mt-0.5 block text-xs text-[#94A3B8] tabular-nums">
                {preview.status === 'valid' &&
                  `${Number(values.currentReading).toLocaleString('en-US')} − ${Number(values.previousReading).toLocaleString('en-US')} meter delta`}
                {preview.status === 'negative' &&
                  'Current reading is lower than previous reading'}
                {preview.status === 'invalid' && 'Enter valid non-negative meter numbers'}
                {preview.status === 'empty' && 'Enter both readings to compute units'}
              </span>
            </div>

            <div className="text-right font-mono tabular-nums">
              {preview.status === 'valid' ? (
                <span className="text-2xl font-semibold tracking-tight text-white">
                  {preview.units?.toLocaleString('en-US', { maximumFractionDigits: 2 })}{' '}
                  <span className="text-xs font-normal text-[#CBD5E1]">kWh</span>
                </span>
              ) : preview.status === 'negative' ? (
                <span className="text-sm font-medium text-[#FCA5A5]">Invalid delta</span>
              ) : preview.status === 'invalid' ? (
                <span className="text-sm font-medium text-[#FCA5A5]">Check values</span>
              ) : (
                <span className="text-2xl font-semibold tracking-tight text-[#64748B]">
                  — <span className="text-xs font-normal">kWh</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <button
            type="submit"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 focus-visible:ring-offset-2"
          >
            <FileCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Generate Bill
          </button>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#D5DBE3] bg-white px-5 py-2.5 text-sm font-semibold text-[#334155] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/30 focus-visible:ring-offset-2"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            Clear Bill
          </button>
        </div>
      </form>
    </section>
  );
}
