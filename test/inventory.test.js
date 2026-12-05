const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 1, sku: 'TEST-1', name: 'Test item', hsn: '1001', price: 10, stock, reserved };
}

function line(item, qty) {
  return { id: item.id, sku: item.sku, name: item.name, hsn: item.hsn, price: item.price, qty };
}

test('CURRENT BEHAVIOUR: accepts the last sellable unit', () => {
  const item = product(1, 0);
  assert.equal(inventory.check([item], [line(item, 1)]).ok, true);
});

test('CURRENT BEHAVIOUR: rejects two units when only one is sellable', () => {
  const item = product(1, 0);
  assert.equal(inventory.check([item], [line(item, 2)]).ok, false);
});

test('CURRENT BEHAVIOUR: accepts zero units when one is sellable', () => {
  const item = product(1, 0);
  assert.deepEqual(inventory.check([item], [line(item, 0)]), { ok: true });
});

test('CURRENT BEHAVIOUR: accepts only the sellable unit when three of four are reserved', () => {
  const item = product(4, 3);
  assert.equal(inventory.getSellableStock(item), 1);
  assert.equal(inventory.check([item], [line(item, 1)]).ok, true);
  assert.equal(inventory.check([item], [line(item, 2)]).ok, false);
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores physical stock', () => {
  const item = product(4, 1);
  const order = { id: 1, status: 'pending', paymentMode: 'cash', items: [line(item, 2)] };
  const db = { products: [item], orders: [order] };

  assert.deepEqual([item.stock, item.reserved], [4, 1]);
  inventory.reserve(db.products, order.items);
  assert.deepEqual([item.stock, item.reserved], [2, 1]);
  assert.equal(orders.cancel(db, order.id).ok, true);
  assert.equal(order.status, 'cancelled');
  assert.deepEqual([item.stock, item.reserved], [4, 1]);
});

test('INVENTORY FIX: sells exactly the remaining sellable stock and restores it once', () => {
  const item = product(4, 3);
  const order = { id: 1, status: 'pending', paymentMode: 'cash', items: [line(item, 1)] };
  const db = { products: [item], orders: [order] };

  assert.equal(inventory.check(db.products, order.items).ok, true);
  assert.equal(inventory.check(db.products, [line(item, 2)]).ok, false);
  assert.equal(inventory.check(db.products, [line(item, 1), line(item, 1)]).ok, false);
  inventory.reserve(db.products, order.items);
  assert.deepEqual([item.stock, item.reserved], [3, 3]);
  assert.equal(orders.cancel(db, order.id).ok, true);
  assert.deepEqual([item.stock, item.reserved], [4, 3]);
  assert.equal(orders.cancel(db, order.id).ok, false);
  assert.deepEqual([item.stock, item.reserved], [4, 3]);
});
