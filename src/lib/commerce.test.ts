import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderPricing,
  validateCheckoutPayload,
  normalizeBangladeshPhone,
  generateOrderCode,
  canPerformAdminAction,
  formatBDT,
} from './commerce';

test('calculateOrderPricing computes sale discount and delivery correctly', () => {
  const res = calculateOrderPricing({
    regularUnitPrice: 650,
    saleUnitPrice: 550,
    quantity: 2,
    deliveryZone: 'inside_dhaka',
    dhakaCharge: 70,
    outsideDhakaCharge: 130,
    freeDeliveryThreshold: 2000,
    minOrderAmount: 300,
  });

  assert.equal(res.effectiveUnitPrice, 550);
  assert.equal(res.subtotal, 1100);
  assert.equal(res.discount, 200);
  assert.equal(res.deliveryCharge, 70);
  assert.equal(res.totalAmount, 1170);
  assert.equal(res.freeDeliveryApplied, false);
  assert.equal(res.meetsMinOrder, true);
});

test('calculateOrderPricing applies free delivery threshold when met', () => {
  const res = calculateOrderPricing({
    regularUnitPrice: 1200,
    saleUnitPrice: null,
    quantity: 2,
    deliveryZone: 'outside_dhaka',
    dhakaCharge: 70,
    outsideDhakaCharge: 130,
    freeDeliveryThreshold: 2000,
    minOrderAmount: 300,
  });

  assert.equal(res.subtotal, 2400);
  assert.equal(res.discount, 0);
  assert.equal(res.freeDeliveryApplied, true);
  assert.equal(res.deliveryCharge, 0);
  assert.equal(res.totalAmount, 2400);
});

test('calculateOrderPricing ignores invalid sale price higher than regular price', () => {
  const res = calculateOrderPricing({
    regularUnitPrice: 500,
    saleUnitPrice: 600,
    quantity: 1,
    deliveryZone: 'inside_dhaka',
    dhakaCharge: 70,
    outsideDhakaCharge: 130,
    freeDeliveryThreshold: 0,
    minOrderAmount: 500,
  });

  assert.equal(res.effectiveUnitPrice, 500);
  assert.equal(res.discount, 0);
  assert.equal(res.meetsMinOrder, true);
});

test('normalizeBangladeshPhone normalizes +880 and 880 prefixes', () => {
  assert.equal(normalizeBangladeshPhone('+880 1711-223344'), '01711223344');
  assert.equal(normalizeBangladeshPhone('8801811223344'), '01811223344');
  assert.equal(normalizeBangladeshPhone('01911223344'), '01911223344');
});

test('validateCheckoutPayload catches missing fields and invalid BD mobile', () => {
  const bad = validateCheckoutPayload({
    customerName: 'A',
    customerPhone: '12345',
    district: '',
    thana: 'Mirpur',
    fullAddress: 'abc',
    productId: '',
    quantity: 0,
    deliveryZone: 'invalid',
  });

  assert.equal(bad.valid, false);
  assert.ok(bad.errors.customerName);
  assert.ok(bad.errors.customerPhone);
  assert.ok(bad.errors.district);
  assert.ok(bad.errors.fullAddress);
  assert.ok(bad.errors.productId);
  assert.ok(bad.errors.quantity);
  assert.ok(bad.errors.deliveryZone);

  const good = validateCheckoutPayload({
    customerName: 'রফিকুল ইসলাম',
    customerPhone: '+8801712345678',
    district: 'ঢাকা',
    thana: 'ধানমন্ডি',
    fullAddress: 'বাসা ১২, রোড ৫, ধানমন্ডি, ঢাকা',
    productId: 'prod-1',
    quantity: 2,
    deliveryZone: 'inside_dhaka',
  });

  assert.equal(good.valid, true);
  assert.equal(good.normalizedPhone, '01712345678');
});

test('generateOrderCode formats deterministic RF-YYYYMMDD-SUFFIX codes', () => {
  const date = new Date('2026-12-05T10:00:00Z');
  assert.equal(generateOrderCode(date, 'A9K2'), 'RF-20261205-A9K2');
});

test('canPerformAdminAction enforces OWNER, ADMIN, and MANAGER permissions', () => {
  assert.equal(canPerformAdminAction('OWNER', 'transfer_ownership'), true);
  assert.equal(canPerformAdminAction('OWNER', 'manage_team'), true);
  assert.equal(canPerformAdminAction('ADMIN', 'transfer_ownership'), false);
  assert.equal(canPerformAdminAction('ADMIN', 'manage_products'), true);
  assert.equal(canPerformAdminAction('MANAGER', 'manage_orders'), true);
  assert.equal(canPerformAdminAction('MANAGER', 'manage_products'), false);
  assert.equal(canPerformAdminAction('MANAGER', 'delete_orders'), false);
});

test('formatBDT formats currency cleanly', () => {
  assert.equal(formatBDT(1250), '৳ 1,250');
});
