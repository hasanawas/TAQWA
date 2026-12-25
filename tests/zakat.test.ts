import assert from 'node:assert/strict';
import { test } from 'node:test';
import { amountText, currencyIn, noWealth, parseAmount, zakatOf } from '../src/lib/zakat.ts';

test('zakat is a fortieth, from the limit on', () => {
  const w = { ...noWealth, basis: 'silver' as const, silverPrice: 100, goldPrice: 10000 };
  assert.equal(zakatOf({ ...w, cash: 59499 }).due, 0);
  assert.equal(zakatOf({ ...w, cash: 59500 }).due, 1487.5);
  assert.equal(zakatOf({ ...w, basis: 'gold', cash: 849999 }).due, 0);
  assert.equal(zakatOf({ ...w, basis: 'gold', cash: 850000 }).due, 21250);
  // 12 g of 18 karat hold 9 g of pure gold.
  assert.equal(zakatOf({ ...w, gold: 12, karat: 18 }).gold, 90000);
  const mixed = zakatOf({ ...w, cash: 100000, goods: 50000, owed: 20000, debts: 30000, silver: 100, given: 1000 });
  assert.equal(mixed.total, 150000);
  assert.equal(mixed.due, 3750);
  assert.equal(mixed.left, 2750);
});

test('without a price nothing is said to be due', () => {
  assert.equal(zakatOf({ ...noWealth, cash: 1e6 }).due, 0);
  assert.equal(zakatOf({ ...noWealth, cash: 10, debts: 500, silverPrice: 1 }).total, 0);
});

test('amounts are read the way people type them', () => {
  const cases: [string, number][] = [['1250', 1250], ['1,250', 1250], ['1,250.50', 1250.5], ['1250,5', 1250.5], ['1.250,75', 1250.75], ['12.5', 12.5], ['1 250 000', 1250000], ['1,25,000', 125000], ['1.250.000', 1250000], ['Rs 500', 500], ['١٢٥٠٫٥', 1250.5], ['۱۲۵', 125], ['', 0], ['.', 0]];
  for (const [text, n] of cases) assert.equal(parseAmount(text), n, text);
  assert.equal(amountText(1234567.5), '1,234,567.50');
  assert.equal(amountText(250), '250');
  assert.equal(currencyIn('LK'), 'Rs');
  assert.equal(currencyIn('DE'), '€');
  assert.equal(currencyIn(''), '');
});
