import type { CurrencyCode } from '../types/billing';
import { formatMoney } from '../utils/billing';
import type {
  CategoryComparisonRow,
  CostComposition,
  UsageCurvePoint,
} from '../utils/statistics';

interface StackedCostBarChartProps {
  curve: UsageCurvePoint[];
  currency: CurrencyCode;
  selectedUnits: number;
  onSelectUnits: (units: number) => void;
}

export function StackedCostBarChart({
  curve,
  currency,
  selectedUnits,
  onSelectUnits,
}: StackedCostBarChartProps) {
  const w = 640;
  const h = 240;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxTotal = Math.max(
    ...curve.map((p) => p.energyCharge + p.fixedCharge + p.taxAmount),
    1
  );
  const yMax = maxTotal * 1.1;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(yMax * t));

  const slotW = plotW / curve.length;
  const barW = Math.min(30, slotW * 0.62);
  const toH = (val: number) => (val / yMax) * plotH;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label="Stacked column chart showing energy charge, fixed charge, and tax across electricity usage tiers"
        className="h-auto w-full min-w-[460px]"
      >
        {yTicks.map((tick) => {
          const y = padT + plotH - toH(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="#E8ECF2"
                strokeDasharray={tick === 0 ? undefined : '3 3'}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-[#64748B] font-mono text-[10px]"
              >
                {tick.toLocaleString('en-US')}
              </text>
            </g>
          );
        })}

        {curve.map((pt, idx) => {
          const cx = padL + idx * slotW + slotW / 2;
          const x = cx - barW / 2;
          const energyH = toH(pt.energyCharge);
          const fixedH = toH(pt.fixedCharge);
          const taxH = toH(pt.taxAmount);

          const baseBottom = padT + plotH;
          const energyY = baseBottom - energyH;
          const fixedY = energyY - fixedH;
          const taxY = fixedY - taxH;
          const isSelected = pt.units === selectedUnits;

          return (
            <g
              key={pt.units}
              role="button"
              tabIndex={0}
              aria-label={`${pt.units} kWh: Energy ${formatMoney(pt.energyCharge, currency)}, Fixed ${formatMoney(pt.fixedCharge, currency)}, Tax ${formatMoney(pt.taxAmount, currency)}`}
              onClick={() => onSelectUnits(pt.units)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectUnits(pt.units);
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              {isSelected && (
                <rect
                  x={cx - slotW * 0.44}
                  y={padT}
                  width={slotW * 0.88}
                  height={plotH}
                  rx="4"
                  fill="#EFF6FF"
                />
              )}
              <rect
                x={x}
                y={energyY}
                width={barW}
                height={Math.max(0, energyH)}
                fill={isSelected ? '#1E40AF' : '#1D4ED8'}
              />
              <rect
                x={x}
                y={fixedY}
                width={barW}
                height={Math.max(0, fixedH)}
                fill="#475569"
              />
              <rect
                x={x}
                y={taxY}
                width={barW}
                height={Math.max(0, taxH)}
                rx="2"
                fill="#93C5FD"
              />
              <text
                x={cx}
                y={h - 11}
                textAnchor="middle"
                className={`font-mono text-[10px] ${
                  isSelected ? 'fill-[#0F172A] font-semibold' : 'fill-[#64748B]'
                }`}
              >
                {pt.units}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface RateComparisonChartProps {
  curve: UsageCurvePoint[];
  currency: CurrencyCode;
  selectedUnits: number;
  onSelectUnits: (units: number) => void;
}

export function RateComparisonChart({
  curve,
  currency,
  selectedUnits,
  onSelectUnits,
}: RateComparisonChartProps) {
  const nonZero = curve.filter((p) => p.units > 0);
  const w = 640;
  const h = 240;
  const padL = 48;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxRate = Math.max(
    ...nonZero.map((p) => Math.max(p.effectiveRate, p.marginalRate)),
    1
  );
  const yMax = Math.ceil(maxRate * 1.15);
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Number((yMax * t).toFixed(1)));

  const toX = (units: number) => padL + (units / 1000) * plotW;
  const toY = (rate: number) => padT + plotH - (rate / yMax) * plotH;

  const avgPath = nonZero
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.units).toFixed(1)} ${toY(p.effectiveRate).toFixed(1)}`)
    .join(' ');

  const marginalPath = nonZero
    .map((p, idx) => {
      const x = toX(p.units).toFixed(1);
      const y = toY(p.marginalRate).toFixed(1);
      if (idx === 0) return `M ${x} ${y}`;
      const prevY = toY(nonZero[idx - 1].marginalRate).toFixed(1);
      return `L ${x} ${prevY} L ${x} ${y}`;
    })
    .join(' ');

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label="Dual line chart comparing effective average cost per kWh against marginal slab rate"
        className="h-auto w-full min-w-[460px]"
      >
        {yTicks.map((val) => {
          const y = toY(val);
          return (
            <g key={val}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="#E8ECF2"
                strokeDasharray={val === 0 ? undefined : '3 3'}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-[#64748B] font-mono text-[10px]"
              >
                {val.toFixed(1)}
              </text>
            </g>
          );
        })}

        {[0, 200, 400, 600, 800, 1000].map((u) => (
          <text
            key={u}
            x={toX(u)}
            y={h - 11}
            textAnchor="middle"
            className="fill-[#64748B] font-mono text-[10px]"
          >
            {u}
          </text>
        ))}

        <path
          d={marginalPath}
          fill="none"
          stroke="#475569"
          strokeWidth="2"
          strokeDasharray="5 3"
        />
        <path
          d={avgPath}
          fill="none"
          stroke="#1D4ED8"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {nonZero.map((pt) => {
          const active = pt.units === selectedUnits;
          return (
            <g
              key={pt.units}
              role="button"
              tabIndex={0}
              aria-label={`${pt.units} kWh: Avg ${formatMoney(pt.effectiveRate, currency)}/kWh, Marginal ${formatMoney(pt.marginalRate, currency)}/kWh`}
              onClick={() => onSelectUnits(pt.units)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectUnits(pt.units);
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <circle
                cx={toX(pt.units)}
                cy={toY(pt.effectiveRate)}
                r={active ? 6 : 3.8}
                fill={active ? '#0F172A' : '#FFFFFF'}
                stroke="#1D4ED8"
                strokeWidth="2"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface CostDonutChartProps {
  composition: CostComposition;
  currency: CurrencyCode;
}

export function CostDonutChart({ composition, currency }: CostDonutChartProps) {
  const size = 152;
  const stroke = 20;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { key: 'energy', pct: composition.energyPercent, color: '#1D4ED8' },
    { key: 'fixed', pct: composition.fixedPercent, color: '#475569' },
    { key: 'tax', pct: composition.taxPercent, color: '#93C5FD' },
  ];

  let offset = 0;

  return (
    <div className="relative flex h-[152px] w-[152px] shrink-0 items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`Donut chart of total bill share: Energy ${composition.energyPercent.toFixed(1)}%, Fixed ${composition.fixedPercent.toFixed(1)}%, Tax ${composition.taxPercent.toFixed(1)}%`}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#EEF1F5"
          strokeWidth={stroke}
        />
        {segments.map((seg) => {
          const dash = (seg.pct / 100) * circumference;
          const dashOffset = -offset;
          offset += dash;
          if (seg.pct <= 0) return null;
          return (
            <circle
              key={seg.key}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={stroke}
              strokeDasharray={`${dash} ${circumference}`}
              strokeDashoffset={dashOffset}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[10px] font-medium text-[#64748B]">Total</span>
        <span className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
          {formatMoney(composition.totalAmount, currency)}
        </span>
      </div>
    </div>
  );
}

interface CategoryGroupedChartProps {
  rows: CategoryComparisonRow[];
  currency: CurrencyCode;
  selectedCategory: string;
}

export function CategoryGroupedChart({
  rows,
  currency,
  selectedCategory,
}: CategoryGroupedChartProps) {
  const w = 360;
  const h = 156;
  const padL = 48;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxVal = Math.max(...rows.map((r) => r.totalAmount), 1) * 1.12;
  const slotW = plotW / rows.length;
  const barW = Math.min(44, slotW * 0.48);
  const toH = (v: number) => (v / maxVal) * plotH;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label="Bar chart comparing Domestic, Commercial, and Industrial bills at the same consumption"
      className="h-auto w-full"
    >
      {[0, 0.5, 1].map((t) => {
        const val = Math.round(maxVal * t);
        const y = padT + plotH - toH(val);
        return (
          <g key={t}>
            <line
              x1={padL}
              y1={y}
              x2={w - padR}
              y2={y}
              stroke="#E8ECF2"
              strokeDasharray={t === 0 ? undefined : '3 3'}
            />
            <text
              x={padL - 6}
              y={y + 3}
              textAnchor="end"
              className="fill-[#64748B] font-mono text-[9.5px]"
            >
              {val.toLocaleString('en-US')}
            </text>
          </g>
        );
      })}

      {rows.map((row, idx) => {
        const cx = padL + idx * slotW + slotW / 2;
        const barH = toH(row.totalAmount);
        const y = padT + plotH - barH;
        const isActive = row.category === selectedCategory;
        const shortName =
          row.category === 'domestic'
            ? 'Domestic'
            : row.category === 'commercial'
              ? 'Commercial'
              : 'Industrial';
        return (
          <g key={row.category}>
            <rect
              x={cx - barW / 2}
              y={y}
              width={barW}
              height={Math.max(2, barH)}
              rx="4"
              fill={isActive ? '#1D4ED8' : '#94A3B8'}
            />
            <text
              x={cx}
              y={Math.max(11, y - 5)}
              textAnchor="middle"
              className="fill-[#0F172A] font-mono text-[9.5px] font-semibold"
            >
              {formatMoney(row.totalAmount, currency).replace('.00', '')}
            </text>
            <text
              x={cx}
              y={h - 9}
              textAnchor="middle"
              className={`text-[10.5px] ${
                isActive ? 'fill-[#0F172A] font-semibold' : 'fill-[#526071]'
              }`}
            >
              {shortName}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
