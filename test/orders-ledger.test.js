'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');
const orders = require('../lib/orders');

const orderDb = {
  orders: [
    { id: 1, date: '15/03/2022' },
    { id: 2, date: '30/01/2022' },
    { id: 3, date: '28/12/2021' }
  ]
};

function listedIds(filters) {
  return orders.list(orderDb, filters).map((order) => order.id);
}

function settlementDb() {
  return {
    customers: [{
      id: 1,
      name: 'Meera',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('CURRENT BEHAVIOUR: default order sorts newest calendar date first', () => {
  assert.deepEqual(listedIds(), [1, 2, 3]);
});

test('CURRENT BEHAVIOUR: date-picker bounds compare calendar dates', () => {
  assert.deepEqual(listedIds({ from: '2022-01-30' }), [1, 2]);
  assert.deepEqual(listedIds({ to: '2022-03-15' }), [1, 2, 3]);
  assert.deepEqual(listedIds({ from: '2022-01-30', to: '2022-03-15' }), [1, 2]);
});

test('CURRENT BEHAVIOUR: normalizeDateKey returns year-first text', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '2022-03-15');
  assert.equal(dates.normalizeDateKey(''), '');
  assert.equal(dates.getFiscalYear('31/03/2022'), 'FY21-22');
  assert.equal(dates.getFiscalYear('2022-04-01'), 'FY22-23');
});

test('CURRENT BEHAVIOUR: numeric settlement reduces the balance by 500', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 1, 500);
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('CURRENT BEHAVIOUR: string settlement adds to the settled total numerically', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 1, '500');
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlements leave the ledger untouched', () => {
  for (const amount of [0, -500]) {
    const db = settlementDb();
    assert.deepEqual(ledger.recordSettlement(db, 1, amount), {
      ok: false,
      error: 'Settlement amount must be greater than zero'
    });
    assert.deepEqual(db, settlementDb());
  }
});

test('CURRENT BEHAVIOUR: non-numeric text leaves the ledger untouched', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 1, 'invalid');
  assert.equal(result.ok, false);
  assert.deepEqual(db, settlementDb());
});

test('ORDER HISTORY FIX: sorts by calendar date and includes both date-picker bounds', () => {
  assert.deepEqual(listedIds(), [1, 2, 3]);
  assert.deepEqual(listedIds({ from: '2022-01-30' }), [1, 2]);
  assert.deepEqual(listedIds({ to: '2022-03-15' }), [1, 2, 3]);
  assert.deepEqual(listedIds({ from: '2022-01-30', to: '2022-03-15' }), [1, 2]);
});

test('KHATA FIX: string amount 500 leaves Meera owing 732.01', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 1, '500');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('KHATA FIX: invalid amounts leave the ledger untouched', () => {
  for (const amount of ['invalid', Infinity, true, [500], {}, '', ' ', null, 0, -500]) {
    const db = settlementDb();
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.deepEqual(db, settlementDb());
  }
});
