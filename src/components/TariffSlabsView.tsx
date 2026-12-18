import { RotateCcw } from 'lucide-react';
import type { CurrencyCode, TariffCategory, TariffConfig } from '../types/billing';
import { CURRENCIES, formatSlabRange, sanitizeTariffSlabRate } from '../utils/billing';

interface TariffSlabsViewProps {
  tariffs: Record<TariffCategory, TariffConfig>;
  selectedCategory: TariffCategory;
  currency: CurrencyCode;
  onSelectCategory: (cat: TariffCategory) => void;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onUpdateTariffMeta: (
    category: TariffCategory,
    field: 'fixedCharge' | 'taxRatePercent' | 'dueDays',
    value: number
  ) => void;
  onUpdateSlabRate: (category: TariffCategory, slabId: string, rate: number) => void;
  onResetDefaults: () => void;
}

const CATEGORIES: { id: TariffCategory; label: string }[] = [
  { id: 'domestic', label: 'Domestic' },
  { id: 'commercial', label: 'Commercial' },
  { id: 'industrial', label: 'Industrial' },
];

export function TariffSlabsView({
  tariffs,
  selectedCategory,
  currency,
  onSelectCategory,
  onCurrencyChange,
  onUpdateTariffMeta,
  onUpdateSlabRate,
  onResetDefaults,
}: TariffSlabsViewProps) {
  const activeTariff = tariffs[selectedCategory];
  const currencySymbol = CURRENCIES[currency].symbol;

  return (
    <section aria-labelledby="tariff-heading" className="mx-auto max-w-[1040px] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="tariff-heading" className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Tariff Slabs &amp; Tax Rates
          </h1>
          <p className="mt-1 text-sm text-[#526071]">
            Customize progressive slab rates, fixed charges, and electricity duty. Changes sync immediately to the calculator and usage statistics.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-[#D5DBE3] bg-white px-4 py-2 text-xs font-semibold text-[#334155] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/30"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Defaults
        </button>
      </div>

      <div className="rounded-xl border border-[#E2E6EC] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8ECF2] pb-5">
          <div
            role="radiogroup"
            aria-label="Select tariff category to edit"
            className="inline-flex gap-1 rounded-lg bg-[#F1F3F6] p-1"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectCategory(cat.id)}
                  className={`min-h-[36px] whitespace-nowrap rounded-md px-4 py-1.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 ${
                    active ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#526071] hover:text-[#0F172A]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <label htmlFor="currency-select" className="text-xs font-medium text-[#475569]">
              Currency
            </label>
            <select
              id="currency-select"
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
              className="min-h-[36px] rounded-lg border border-[#D5DBE3] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {CURRENCIES[code].symbol} — {CURRENCIES[code].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-b border-[#E8ECF2] py-5 sm:grid-cols-3">
          <div>
            <label htmlFor="fixed-charge-input" className="mb-1.5 block text-xs font-medium text-[#334155]">
              Fixed Charge ({currencySymbol})
            </label>
            <input
              id="fixed-charge-input"
              type="number"
              min="0"
              step="0.5"
              value={activeTariff.fixedCharge}
              onChange={(e) =>
                onUpdateTariffMeta(
                  selectedCategory,
                  'fixedCharge',
                  sanitizeTariffSlabRate(e.target.value, activeTariff.fixedCharge)
                )
              }
              className="w-full rounded-lg border border-[#D5DBE3] bg-white px-3.5 py-2 font-mono text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div>
            <label htmlFor="tax-rate-input" className="mb-1.5 block text-xs font-medium text-[#334155]">
              Tax / Duty Rate (%)
            </label>
            <input
              id="tax-rate-input"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={activeTariff.taxRatePercent}
              onChange={(e) => {
                const parsed = sanitizeTariffSlabRate(e.target.value, activeTariff.taxRatePercent);
                onUpdateTariffMeta(selectedCategory, 'taxRatePercent', Math.min(100, parsed));
              }}
              className="w-full rounded-lg border border-[#D5DBE3] bg-white px-3.5 py-2 font-mono text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div>
            <label htmlFor="due-days-input" className="mb-1.5 block text-xs font-medium text-[#334155]">
              Payment Grace Period (Days)
            </label>
            <input
              id="due-days-input"
              type="number"
              min="1"
              max="90"
              step="1"
              value={activeTariff.dueDays}
              onChange={(e) => {
                const parsed = Math.round(Number(e.target.value));
                if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 90) {
                  onUpdateTariffMeta(selectedCategory, 'dueDays', parsed);
                }
              }}
              className="w-full rounded-lg border border-[#D5DBE3] bg-white px-3.5 py-2 font-mono text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
        </div>

        <div className="overflow-x-auto pt-4">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E6EC] text-xs font-medium text-[#64748B]">
                <th className="py-2.5 pr-4 font-medium">Slab Tier</th>
                <th className="py-2.5 px-4 font-medium">Unit Range</th>
                <th className="py-2.5 px-4 font-medium">Step Width</th>
                <th className="py-2.5 pl-4 text-right font-medium">Rate per kWh ({currencySymbol})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F5]">
              {activeTariff.slabs.map((slab) => {
                const widthText =
                  slab.maxUnits === null ? 'Unlimited' : `${slab.maxUnits - slab.minUnits} kWh`;
                return (
                  <tr key={slab.id} className="h-[52px]">
                    <td className="py-2.5 pr-4 font-semibold text-[#0F172A]">{slab.label}</td>
                    <td className="py-2.5 px-4 font-mono text-xs text-[#526071] tabular-nums">
                      {formatSlabRange(slab)}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-[#526071] tabular-nums">
                      {widthText}
                    </td>
                    <td className="py-2.5 pl-4 text-right">
                      <label htmlFor={`rate-${slab.id}`} className="sr-only">
                        Rate per kWh for {slab.label}
                      </label>
                      <input
                        id={`rate-${slab.id}`}
                        type="number"
                        min="0"
                        step="0.1"
                        value={slab.ratePerUnit}
                        onChange={(e) =>
                          onUpdateSlabRate(
                            selectedCategory,
                            slab.id,
                            sanitizeTariffSlabRate(e.target.value, slab.ratePerUnit)
                          )
                        }
                        className="ml-auto w-28 rounded-lg border border-[#D5DBE3] bg-white px-3 py-1.5 text-right font-mono text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
