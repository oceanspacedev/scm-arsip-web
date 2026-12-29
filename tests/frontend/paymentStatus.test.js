import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paymentStatus, paymentStatusOptions } from '../../resources/js/utils/paymentStatus.js';

test('empat status pembayaran memakai warna berbeda dan nilai yang diterima API', () => {
  const badges = ['Waiting Payment', 'CBD (Cash Before Delivery)', 'Tempo', 'Paid (Lunas)'].map(paymentStatus);
  assert.deepEqual(badges.map(b => b.value), ['WAITING PAYMENT', 'cbd', 'tempo', 'PAID']);
  assert.equal(new Set(badges.map(b => b.color)).size, 4);
  assert.deepEqual(paymentStatus(' LUNAS '), paymentStatus('PAID'));
  assert.deepEqual(paymentStatus('CBD'), badges[1]);
  assert.deepEqual(paymentStatus(null), badges[0]);
});

test('status tambahan tetap terbaca dan pilihan ganda disatukan', () => {
  assert.equal(paymentStatus('Termin 50%').label, 'Termin 50%');
  assert.deepEqual(paymentStatusOptions(['Paid (Lunas)', 'LUNAS', 'PAID'], 'Termin 50%'), [
    { value: 'Termin 50%', label: 'Termin 50%' },
    { value: 'PAID', label: 'Paid (Lunas)' },
  ]);
});
