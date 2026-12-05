'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const cases = [
  {
    name: 'INVOICE CHECKOUT PARITY: #1001 mixed 5% and 12% items without a coupon',
    items: [
      { name: 'Rice', sku: 'GRN-001', hsn: '1006', price: 640, qty: 1, gstRate: null },
      { name: 'Ghee', sku: 'DRY-001', hsn: '0405', price: 450, qty: 1, gstRate: null }
    ],
    coupon: '',
    checkout: { subtotal: 1090, discount: 0, tax: 86, total: 1176 },
    invoice: { subtotal: 1090, discount: 0, tax: 86, total: 1176 },
    invoiceRates: [5, 12]
  },
  {
    name: 'INVOICE CHECKOUT PARITY: #1002 SAVE10 on mixed GST items',
    items: [
      { name: 'Rice', sku: 'GRN-001', hsn: '1006', price: 640, qty: 1, gstRate: null },
      { name: 'Ghee', sku: 'DRY-001', hsn: '0405', price: 450, qty: 1, gstRate: null }
    ],
    coupon: 'SAVE10',
    checkout: { subtotal: 1090, discount: 109, tax: 77.4, total: 1058.4 },
    invoice: { subtotal: 1090, discount: 109, tax: 77.4, total: 1058.4 },
    invoiceRates: [5, 12]
  },
  {
    name: 'INVOICE CHECKOUT PARITY: #1004 SAVE10 on ₹2,240 honors the ₹150 checkout cap',
    items: [
      { name: 'Groundnut Oil', sku: 'OIL-002', hsn: '1508', price: 1120, qty: 2, gstRate: null }
    ],
    coupon: 'SAVE10',
    checkout: { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 },
    invoice: { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 },
    invoiceRates: [5]
  },
  {
    name: 'INVOICE CHECKOUT PARITY: #1008 all 18% items without a coupon',
    items: [
      { name: 'Tea', sku: 'BEV-001', hsn: '0902', price: 140, qty: 2, gstRate: null },
      { name: 'Sherbet', sku: 'BEV-003', hsn: '2106', price: 180, qty: 1, gstRate: null }
    ],
    coupon: '',
    checkout: { subtotal: 460, discount: 0, tax: 82.8, total: 542.8 },
    invoice: { subtotal: 460, discount: 0, tax: 82.8, total: 542.8 },
    invoiceRates: [18, 18]
  }
];

for (const scenario of cases) {
  test(scenario.name, () => {
    const checkout = pricing.computeTotals(scenario.items, scenario.coupon);
    const figures = invoice.computeInvoiceFigures({
      id: Number(scenario.name.match(/#(\d+)/)[1]),
      items: scenario.items,
      coupon: scenario.coupon
    });

    assert.deepEqual(
      { subtotal: checkout.subtotal, discount: checkout.discount, tax: checkout.tax, total: checkout.total },
      scenario.checkout
    );
    assert.deepEqual(
      { subtotal: figures.subtotal, discount: figures.discount, tax: figures.tax, total: figures.total },
      scenario.invoice
    );
    assert.deepEqual(figures.rows.map((row) => row.gstPercent), scenario.invoiceRates);
  });
}

test('INVOICE FIX: invoice figures and line GST match checkout pricing', () => {
  for (const scenario of cases) {
    const checkout = pricing.computeTotals(scenario.items, scenario.coupon);
    const figures = invoice.computeInvoiceFigures({
      id: Number(scenario.name.match(/#(\d+)/)[1]),
      items: scenario.items,
      coupon: scenario.coupon
    });

    assert.deepEqual(
      { subtotal: figures.subtotal, discount: figures.discount, tax: figures.tax, total: figures.total },
      { subtotal: checkout.subtotal, discount: checkout.discount, tax: checkout.tax, total: checkout.total },
      scenario.name
    );
    assert.deepEqual(
      figures.rows.map((row) => ({ gstPercent: row.gstPercent, lineTax: row.lineTax })),
      checkout.lines.map((line) => ({ gstPercent: line.gstPercent, lineTax: line.tax })),
      scenario.name
    );
  }
});
