import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBill,
  computeUnitsPreview,
  createGeneratedBill,
  DEFAULT_TARIFFS,
  formatBillingMonth,
  formatMoney,
  getEmptyFormValues,
  getSampleFormValues,
  validateBillForm,
} from './billing';

test('calculateBill handles zero consumption cleanly', () => {
  const result = calculateBill(1500, 1500, DEFAULT_TARIFFS.domestic);
  assert.equal(result.unitsConsumed, 0);
  assert.equal(result.energyCharge, 0);
  assert.equal(result.fixedCharge, 75);
  assert.equal(result.subtotal, 75);
  assert.equal(result.taxAmount, 6.75);
  assert.equal(result.rawTotal, 81.75);
  assert.equal(result.totalAmount, 82);
  assert.equal(result.roundOff, 0.25);
  assert.equal(result.effectiveRate, 0);
});

test('calculateBill computes progressive domestic slabs accurately', () => {
  // 345 units:
  // 0-100: 100 * 3.5 = 350
  // 101-200: 100 * 4.8 = 480
  // 201-500: 145 * 6.5 = 942.5
  // Above 500: 0
  // Energy = 1772.50, Fixed = 75, Subtotal = 1847.50, Tax (9%) = 166.28
  // Raw total = 2013.78, Total = 2014, RoundOff = 0.22
  const result = calculateBill(4280, 4625, DEFAULT_TARIFFS.domestic);
  assert.equal(result.unitsConsumed, 345);
  assert.equal(result.slabBreakdown[0].units, 100);
  assert.equal(result.slabBreakdown[0].amount, 350);
  assert.equal(result.slabBreakdown[1].units, 100);
  assert.equal(result.slabBreakdown[1].amount, 480);
  assert.equal(result.slabBreakdown[2].units, 145);
  assert.equal(result.slabBreakdown[2].amount, 942.5);
  assert.equal(result.slabBreakdown[3].units, 0);
  assert.equal(result.slabBreakdown[3].amount, 0);
  assert.equal(result.energyCharge, 1772.5);
  assert.equal(result.fixedCharge, 75);
  assert.equal(result.subtotal, 1847.5);
  assert.equal(result.taxAmount, 166.28);
  assert.equal(result.rawTotal, 2013.78);
  assert.equal(result.totalAmount, 2014);
  assert.equal(result.roundOff, 0.22);
});

test('calculateBill spans all slabs above 500 units', () => {
  // 620 units: 100*3.5 + 100*4.8 + 300*6.5 + 120*8.2
  // = 350 + 480 + 1950 + 984 = 3764
  const result = calculateBill(0, 620, DEFAULT_TARIFFS.domestic);
  assert.equal(result.unitsConsumed, 620);
  assert.equal(result.slabBreakdown[2].units, 300);
  assert.equal(result.slabBreakdown[3].units, 120);
  assert.equal(result.slabBreakdown[3].amount, 984);
  assert.equal(result.energyCharge, 3764);
});

test('calculateBill rejects invalid or reversed meter readings', () => {
  assert.throws(() => calculateBill(500, 400, DEFAULT_TARIFFS.domestic));
  assert.throws(() => calculateBill(-10, 100, DEFAULT_TARIFFS.domestic));
});

test('computeUnitsPreview detects empty, valid, negative, and invalid inputs', () => {
  assert.deepEqual(computeUnitsPreview('', '100'), { units: null, status: 'empty' });
  assert.deepEqual(computeUnitsPreview('100', '250.5'), { units: 150.5, status: 'valid' });
  assert.deepEqual(computeUnitsPreview('300', '200'), { units: -100, status: 'negative' });
  assert.deepEqual(computeUnitsPreview('-5', '100'), { units: null, status: 'invalid' });
});

test('validateBillForm catches empty required fields and reversed readings', () => {
  const emptyErrors = validateBillForm(getEmptyFormValues());
  assert.ok(emptyErrors.consumerName);
  assert.ok(emptyErrors.consumerId);
  assert.ok(emptyErrors.meterNumber);
  assert.ok(emptyErrors.billingMonth);
  assert.ok(emptyErrors.previousReading);
  assert.ok(emptyErrors.currentReading);

  const reversedErrors = validateBillForm({
    ...getSampleFormValues(),
    previousReading: '900',
    currentReading: '850',
  });
  assert.equal(reversedErrors.currentReading, 'Current reading cannot be less than previous reading.');

  const validErrors = validateBillForm(getSampleFormValues());
  assert.equal(Object.keys(validErrors).length, 0);
});

test('createGeneratedBill builds complete receipt metadata and formatted helpers', () => {
  const fixedDate = new Date('2026-12-18T10:15:00.000Z');
  const bill = createGeneratedBill(getSampleFormValues(), DEFAULT_TARIFFS.domestic, 'INR', fixedDate);
  assert.equal(bill.consumerName, 'Aarav Kulkarni');
  assert.equal(bill.consumerId, 'VL-2026-4819');
  assert.equal(bill.meterNumber, 'MTR-88412-B');
  assert.equal(bill.calculation.unitsConsumed, 345);
  assert.equal(bill.calculation.totalAmount, 2014);
  assert.match(bill.invoiceNumber, /^INV-202612-4819-/);
  assert.equal(formatBillingMonth('2026-12'), 'December 2026');
  assert.equal(formatMoney(2014, 'INR'), '₹2,014.00');
  assert.equal(formatMoney(-0.22, 'USD'), '-$0.22');
});
