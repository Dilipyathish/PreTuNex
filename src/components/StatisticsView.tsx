import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type {
  CurrencyCode,
  GeneratedBill,
  TariffCategory,
  TariffConfig,
} from '../types/billing';
import { formatMoney } from '../utils/billing';
import {
  buildUsageCurve,
  buildUsageCurveCsv,
  compareTariffCategories,
  computeCostComposition,
  computeHistoryStatistics,
  getMarginalRateForUnits,
  STANDARD_USAGE_POINTS,
} from '../utils/statistics';
import {
  CategoryGroupedChart,
  CostDonutChart,
  RateComparisonChart,
  StackedCostBarChart,
} from './UsageCharts';

interface StatisticsViewProps {
  tariffs: Record<TariffCategory, TariffConfig>;
  selectedCategory: TariffCategory;
  currency: CurrencyCode;
  activeBill: GeneratedBill | null;
  history: GeneratedBill[];
  onSelectCategory: (cat: TariffCategory) => void;
  onGoToCalculator: () => void;
}

const CATEGORIES: { id: TariffCategory; label: string }[] = [
  { id: 'domestic', label: 'Domestic' },
  { id: 'commercial', label: 'Commercial' },
  { id: 'industrial', label: 'Industrial' },
];

export function StatisticsView({
  tariffs,
  selectedCategory,
  currency,
  activeBill,
  history,
  onSelectCategory,
  onGoToCalculator,
}: StatisticsViewProps) {
  const [selectedPointUnits, setSelectedPointUnits] = useState<number>(300);
  const activeTariff = tariffs[selectedCategory];

  const referenceUnits = activeBill ? activeBill.calculation.unitsConsumed : 345;

  const curve = useMemo(
    () => buildUsageCurve(activeTariff, STANDARD_USAGE_POINTS),
    [activeTariff]
  );

  const comparison = useMemo(
    () => compareTariffCategories(referenceUnits, tariffs),
    [referenceUnits, tariffs]
  );

  const historyStats = useMemo(() => computeHistoryStatistics(history), [history]);

  const activeComposition = useMemo(() => {
    if (!activeBill) {
      const sampleCurve = buildUsageCurve(activeTariff, [referenceUnits])[0];
      return computeCostComposition(
        sampleCurve.energyCharge,
        sampleCurve.fixedCharge,
        sampleCurve.taxAmount
      );
    }
    return computeCostComposition(
      activeBill.calculation.energyCharge,
      activeBill.calculation.fixedCharge,
      activeBill.calculation.taxAmount
    );
  }, [activeBill, activeTariff, referenceUnits]);

  const inspectedPoint = useMemo(
    () => curve.find((p) => p.units === selectedPointUnits) ?? curve[5] ?? curve[0],
    [curve, selectedPointUnits]
  );

  const activeMarginalRate = getMarginalRateForUnits(referenceUnits, activeTariff);
  const maxBandCount = Math.max(...historyStats.bands.map((b) => b.count), 1);

  const handleExportCsv = () => {
    const csv = buildUsageCurveCsv(curve, activeTariff.name, currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pretunex-usage-stats-${selectedCategory}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-labelledby="statistics-heading" className="mx-auto max-w-[1180px] space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1 id="statistics-heading" className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Usage Statistics
          </h1>
          <p className="mt-1 text-sm text-[#526071]">
            Graphical breakdown of energy, fixed, and tax charges across consumption tiers, effective vs. marginal rates, and tariff category benchmarks.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <div
            role="radiogroup"
            aria-label="Tariff category for statistics"
            className="inline-flex gap-1 rounded-lg bg-[#E9EDF2] p-1"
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
                  className={`min-h-[34px] whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 ${
                    active ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#526071] hover:text-[#0F172A]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-[#D5DBE3] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/30"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      {/* 4-column Summary Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5">
          <span className="block text-xs font-medium text-[#64748B]">
            {activeBill ? 'Active Consumption' : 'Benchmark Consumption'}
          </span>
          <span className="mt-1.5 block font-mono text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums">
            {referenceUnits.toLocaleString('en-US')} <span className="text-sm font-normal text-[#64748B]">kWh</span>
          </span>
          <span className="mt-1 block text-xs text-[#526071]">
            {activeBill ? activeBill.consumerName : `${activeTariff.name} sample`}
          </span>
        </div>

        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5">
          <span className="block text-xs font-medium text-[#64748B]">Effective Cost / kWh</span>
          <span className="mt-1.5 block font-mono text-2xl font-bold tracking-tight text-[#1D4ED8] tabular-nums">
            {formatMoney(
              referenceUnits > 0 ? activeComposition.totalAmount / referenceUnits : 0,
              currency
            )}
          </span>
          <span className="mt-1 block text-xs text-[#526071] tabular-nums">
            Marginal slab rate {formatMoney(activeMarginalRate, currency)} / kWh
          </span>
        </div>

        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5">
          <span className="block text-xs font-medium text-[#64748B]">Energy Share of Total</span>
          <span className="mt-1.5 block font-mono text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums">
            {activeComposition.energyPercent.toFixed(1)}%
          </span>
          <span className="mt-1 block text-xs text-[#526071] tabular-nums">
            Fixed {activeComposition.fixedPercent.toFixed(1)}% · Tax {activeComposition.taxPercent.toFixed(1)}%
          </span>
        </div>

        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5">
          <span className="block text-xs font-medium text-[#64748B]">Saved History Volume</span>
          <span className="mt-1.5 block font-mono text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums">
            {historyStats.totalUnits.toLocaleString('en-US')} <span className="text-sm font-normal text-[#64748B]">kWh</span>
          </span>
          <span className="mt-1 block text-xs text-[#526071] tabular-nums">
            {historyStats.billCount === 0
              ? 'No saved bills recorded yet'
              : `${historyStats.billCount} ${historyStats.billCount === 1 ? 'bill' : 'bills'} · Avg ${historyStats.averageUnits.toLocaleString('en-US')} kWh`}
          </span>
        </div>
      </div>

      {/* Row 1: Stacked Cost Breakdown Bar Chart + Donut & Category Benchmark */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                Cost Breakdown by Usage Tier ({activeTariff.name})
              </h2>
              <p className="text-xs text-[#526071]">
                Stacked Energy Charge, Fixed Charge, and Tax ({activeTariff.taxRatePercent}%) from 0 to 1,000 kWh. Click any bar to inspect.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
              {inspectedPoint.units} kWh · {formatMoney(inspectedPoint.totalAmount, currency)}
            </span>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-[#1D4ED8]" />
              Energy Charge
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-[#475569]" />
              Fixed Charge
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-[#93C5FD]" />
              Tax ({activeTariff.taxRatePercent}%)
            </span>
          </div>

          <StackedCostBarChart
            curve={curve}
            currency={currency}
            selectedUnits={inspectedPoint.units}
            onSelectUnits={setSelectedPointUnits}
          />

          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#EEF1F5] pt-4 text-xs sm:grid-cols-4">
            <div>
              <span className="block text-[#64748B]">Energy Charge</span>
              <span className="mt-0.5 block font-mono font-semibold text-[#0F172A] tabular-nums">
                {formatMoney(inspectedPoint.energyCharge, currency)}
              </span>
            </div>
            <div>
              <span className="block text-[#64748B]">Fixed Charge</span>
              <span className="mt-0.5 block font-mono font-semibold text-[#0F172A] tabular-nums">
                {formatMoney(inspectedPoint.fixedCharge, currency)}
              </span>
            </div>
            <div>
              <span className="block text-[#64748B]">Tax ({activeTariff.taxRatePercent}%)</span>
              <span className="mt-0.5 block font-mono font-semibold text-[#0F172A] tabular-nums">
                {formatMoney(inspectedPoint.taxAmount, currency)}
              </span>
            </div>
            <div>
              <span className="block text-[#64748B]">Avg Rate / kWh</span>
              <span className="mt-0.5 block font-mono font-semibold text-[#1D4ED8] tabular-nums">
                {formatMoney(inspectedPoint.effectiveRate, currency)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#E2E6EC] bg-white p-6 lg:col-span-5">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">Cost Component Share</h2>
            <p className="mt-0.5 text-xs text-[#526071]">
              Exact composition at {referenceUnits.toLocaleString('en-US')} kWh under {activeBill ? activeBill.categoryName : activeTariff.name}.
            </p>

            <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
              <CostDonutChart composition={activeComposition} currency={currency} />
              <dl className="w-full flex-1 divide-y divide-[#EEF1F5] text-xs">
                <div className="flex items-center justify-between py-2">
                  <dt className="flex items-center gap-2 text-[#334155]">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-[#1D4ED8]" />
                    Energy
                  </dt>
                  <dd className="font-mono font-semibold text-[#0F172A] tabular-nums">
                    {activeComposition.energyPercent.toFixed(1)}%
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="flex items-center gap-2 text-[#334155]">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-[#475569]" />
                    Fixed
                  </dt>
                  <dd className="font-mono font-semibold text-[#0F172A] tabular-nums">
                    {activeComposition.fixedPercent.toFixed(1)}%
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="flex items-center gap-2 text-[#334155]">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-[#93C5FD]" />
                    Tax
                  </dt>
                  <dd className="font-mono font-semibold text-[#0F172A] tabular-nums">
                    {activeComposition.taxPercent.toFixed(1)}%
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="mt-5 border-t border-[#E2E6EC] pt-4">
            <h3 className="mb-2 text-xs font-semibold text-[#334155]">
              Category Comparison at {referenceUnits.toLocaleString('en-US')} kWh
            </h3>
            <CategoryGroupedChart
              rows={comparison}
              currency={currency}
              selectedCategory={selectedCategory}
            />
          </div>
        </div>
      </div>

      {/* Row 2: Effective Avg Rate vs. Marginal Slab Rate Dual Chart */}
      <div className="rounded-xl border border-[#E2E6EC] bg-white p-6">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              Effective Average Rate vs. Marginal Slab Rate ({activeTariff.name})
            </h2>
            <p className="text-xs text-[#526071]">
              Notice how fixed charges push average cost higher at 50 kWh, drop to a trough at 100 kWh, then climb toward the peak marginal slab rate.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-0.5 w-4 bg-[#1D4ED8]" />
              Effective Avg / kWh
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-0 w-4 border-t-2 border-dashed border-[#475569]" />
              Marginal Slab Rate
            </span>
          </div>
        </div>

        <RateComparisonChart
          curve={curve}
          currency={currency}
          selectedUnits={inspectedPoint.units}
          onSelectUnits={setSelectedPointUnits}
        />
      </div>

      {/* Row 3: Saved History Analytics */}
      <div className="rounded-xl border border-[#E2E6EC] bg-white p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">Saved Bill Distribution</h2>
            <p className="text-xs text-[#526071]">
              Aggregated usage statistics computed from bills saved in your browser history.
            </p>
          </div>
          {historyStats.billCount === 0 && (
            <button
              type="button"
              onClick={onGoToCalculator}
              className="rounded text-xs font-semibold text-[#1D4ED8] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40"
            >
              Generate a bill to populate
            </button>
          )}
        </div>

        {historyStats.billCount === 0 ? (
          <p className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAFBFD] px-4 py-6 text-center text-sm text-[#526071]">
            No bills have been saved yet. Click Generate Bill in the Calculator to track mean, median, min/max consumption, and slab-band distribution.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:col-span-6">
              <div>
                <span className="block text-xs text-[#64748B]">Mean Usage</span>
                <span className="mt-1 block font-mono text-lg font-bold text-[#0F172A] tabular-nums">
                  {historyStats.averageUnits.toLocaleString('en-US')} kWh
                </span>
              </div>
              <div>
                <span className="block text-xs text-[#64748B]">Median Usage</span>
                <span className="mt-1 block font-mono text-lg font-bold text-[#0F172A] tabular-nums">
                  {historyStats.medianUnits.toLocaleString('en-US')} kWh
                </span>
              </div>
              <div>
                <span className="block text-xs text-[#64748B]">Average Bill</span>
                <span className="mt-1 block font-mono text-lg font-bold text-[#0F172A] tabular-nums">
                  {formatMoney(historyStats.averageBill, currency)}
                </span>
              </div>
              <div>
                <span className="block text-xs text-[#64748B]">Lowest Usage</span>
                <span className="mt-1 block font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                  {historyStats.minUnits.toLocaleString('en-US')} kWh
                </span>
              </div>
              <div>
                <span className="block text-xs text-[#64748B]">Highest Usage</span>
                <span className="mt-1 block font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                  {historyStats.maxUnits.toLocaleString('en-US')} kWh
                </span>
              </div>
              <div>
                <span className="block text-xs text-[#64748B]">Total Revenue</span>
                <span className="mt-1 block font-mono text-base font-semibold text-[#1D4ED8] tabular-nums">
                  {formatMoney(historyStats.totalAmount, currency)}
                </span>
              </div>
            </div>

            <div className="space-y-3 lg:col-span-6">
              <h3 className="text-xs font-semibold text-[#334155]">Bills by Consumption Band</h3>
              {historyStats.bands.map((band) => {
                const widthPct = band.count > 0 ? Math.max(6, (band.count / maxBandCount) * 100) : 0;
                return (
                  <div key={band.id} className="grid grid-cols-[110px_1fr_92px] items-center gap-3 text-xs">
                    <span className="font-mono text-[#334155] tabular-nums">{band.label}</span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF1F5]">
                      {widthPct > 0 && (
                        <div style={{ width: `${widthPct}%` }} className="h-full rounded-full bg-[#1D4ED8]" />
                      )}
                    </div>
                    <span className="text-right font-mono text-[#526071] tabular-nums">
                      {band.count} {band.count === 1 ? 'bill' : 'bills'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Reference Table */}
      <div className="rounded-xl border border-[#E2E6EC] bg-white">
        <div className="border-b border-[#E8ECF2] px-6 py-4">
          <h2 className="text-base font-bold text-[#0F172A]">
            Usage-to-Cost Reference Table ({activeTariff.name})
          </h2>
          <p className="text-xs text-[#526071]">
            Exact charges across standard monthly consumption tiers. Select a row to highlight it across the charts above.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E6EC] bg-[#FAFBFD] text-xs font-medium text-[#64748B]">
                <th className="py-2.5 pr-3 pl-6 font-medium">Units (kWh)</th>
                <th className="py-2.5 px-3 text-right font-medium">Energy Charge</th>
                <th className="py-2.5 px-3 text-right font-medium">Fixed Charge</th>
                <th className="py-2.5 px-3 text-right font-medium">Tax ({activeTariff.taxRatePercent}%)</th>
                <th className="py-2.5 px-3 text-right font-medium">Total Payable</th>
                <th className="py-2.5 px-3 text-right font-medium">Avg / kWh</th>
                <th className="py-2.5 pr-6 pl-3 text-right font-medium">Marginal Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F5]">
              {curve.map((pt) => {
                const isSelected = inspectedPoint.units === pt.units;
                return (
                  <tr
                    key={pt.units}
                    onClick={() => setSelectedPointUnits(pt.units)}
                    className={`h-[40px] cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#EFF6FF]' : 'hover:bg-[#FAFBFD]'
                    }`}
                  >
                    <td className="py-2 pr-3 pl-6 font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                      {pt.units.toLocaleString('en-US')} kWh
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-xs text-[#334155] tabular-nums">
                      {formatMoney(pt.energyCharge, currency)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-xs text-[#526071] tabular-nums">
                      {formatMoney(pt.fixedCharge, currency)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-xs text-[#526071] tabular-nums">
                      {formatMoney(pt.taxAmount, currency)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                      {formatMoney(pt.totalAmount, currency)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-xs text-[#1D4ED8] tabular-nums">
                      {formatMoney(pt.effectiveRate, currency)}
                    </td>
                    <td className="py-2 pr-6 pl-3 text-right font-mono text-xs text-[#526071] tabular-nums">
                      {formatMoney(pt.marginalRate, currency)}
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
