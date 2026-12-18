import test from 'node:test';
import assert from 'node:assert/strict';
import { createGeneratedBill, DEFAULT_TARIFFS } from './billing';
import {
  buildUsageCurve,
  buildUsageCurveCsv,
  compareTariffCategories,
  computeCostComposition,
  computeHistoryStatistics,
  computeMedian,
  getMarginalRateForUnits,
} from './statistics';

test('getMarginalRateForUnits resolves correct slab rate across boundaries', () => {
  assert.equal(getMarginalRateForUnits(0, DEFAULT_TARIFFS.domestic), 3.5);
  assert.equal(getMarginalRateForUnits(100, DEFAULT_TARIFFS.domestic), 3.5);
  assert.equal(getMarginalRateForUnits(101, DEFAULT_TARIFFS.domestic), 4.8);
  assert.equal(getMarginalRateForUnits(250, DEFAULT_TARIFFS.domestic), 6.5);
  assert.equal(getMarginalRateForUnits(800, DEFAULT_TARIFFS.domestic), 8.2);
});

test('buildUsageCurve returns ascending total bills matching real calculateBill', () => {
  const curve = buildUsageCurve(DEFAULT_TARIFFS.domestic, [0, 100, 200, 500]);
  assert.equal(curve.length, 4);
  assert.equal(curve[0].units, 0);
  assert.equal(curve[0].totalAmount, 82);
  assert.equal(curve[1].energyCharge, 350);
  assert.equal(curve[2].energyCharge, 830);
  assert.equal(curve[3].energyCharge, 2780);
  assert.ok(curve[3].effectiveRate > curve[1].effectiveRate);
});

test('computeCostComposition produces percentages summing to 100', () => {
  const comp = computeCostComposition(1772.5, 75, 166.28);
  assert.equal(comp.totalAmount, 2013.78);
  assert.equal(Math.round(comp.energyPercent + comp.fixedPercent + comp.taxPercent), 100);

  const empty = computeCostComposition(0, 0, 0);
  assert.equal(empty.totalAmount, 0);
  assert.equal(empty.energyPercent, 0);
});

test('compareTariffCategories orders domestic, commercial, and industrial totals', () => {
  const rows = compareTariffCategories(345, DEFAULT_TARIFFS);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].category, 'domestic');
  assert.equal(rows[1].category, 'commercial');
  assert.equal(rows[2].category, 'industrial');
  assert.ok(rows[0].totalAmount < rows[1].totalAmount);
  assert.ok(rows[1].totalAmount < rows[2].totalAmount);
});

test('computeMedian handles empty, odd, and even arrays', () => {
  assert.equal(computeMedian([]), 0);
  assert.equal(computeMedian([300, 100, 200]), 200);
  assert.equal(computeMedian([100, 200, 300, 400]), 250);
});

test('computeHistoryStatistics aggregates counts, totals, bands, and categories', () => {
  const emptyStats = computeHistoryStatistics([]);
  assert.equal(emptyStats.billCount, 0);
  assert.equal(emptyStats.totalUnits, 0);

  const bill1 = createGeneratedBill(
    {
      consumerName: 'A',
      consumerId: 'C1',
      meterNumber: 'M1',
      billingMonth: '2026-11',
      category: 'domestic',
      previousReading: '100',
      currentReading: '180',
    },
    DEFAULT_TARIFFS.domestic,
    'INR',
    new Date('2026-11-10T10:00:00Z')
  );
  const bill2 = createGeneratedBill(
    {
      consumerName: 'B',
      consumerId: 'C2',
      meterNumber: 'M2',
      billingMonth: '2026-12',
      category: 'commercial',
      previousReading: '1000',
      currentReading: '1600',
    },
    DEFAULT_TARIFFS.commercial,
    'INR',
    new Date('2026-12-10T10:00:00Z')
  );

  const stats = computeHistoryStatistics([bill1, bill2]);
  assert.equal(stats.billCount, 2);
  assert.equal(stats.totalUnits, 680);
  assert.equal(stats.averageUnits, 340);
  assert.equal(stats.medianUnits, 340);
  assert.equal(stats.minUnits, 80);
  assert.equal(stats.maxUnits, 600);
  assert.equal(stats.bands[0].count, 1); // 0-100
  assert.equal(stats.bands[3].count, 1); // >500
  assert.equal(stats.byCategory[0].count, 1); // domestic
  assert.equal(stats.byCategory[1].count, 1); // commercial
});

test('buildUsageCurveCsv emits valid header and rows', () => {
  const curve = buildUsageCurve(DEFAULT_TARIFFS.domestic, [0, 100]);
  const csv = buildUsageCurveCsv(curve, 'Domestic Residential', 'INR');
  const lines = csv.split('\n');
  assert.equal(lines.length, 3);
  assert.match(lines[0], /Units_kWh,Energy_Charge,Fixed_Charge,Tax_Amount,Total_Payable/);
  assert.match(lines[2], /"Domestic Residential",INR,100,350\.00/);
});
