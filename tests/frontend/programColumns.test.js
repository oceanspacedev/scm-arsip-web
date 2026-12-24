import assert from 'node:assert/strict';
import { test } from 'node:test';
import { programColumns } from '../../resources/js/utils/programColumns.js';

const admin = { master: true, finance: true };
const visibleKeys = layout => layout.visible.map(column => column.key);

test('tampilan ringkas dan semua kolom mempertahankan pilihan sebelumnya', () => {
  const custom = ['status', 'date', 'program', 'date', 'obsolete'];
  const layout = mode => programColumns(admin, { mode, custom });
  assert.equal(layout('all').visible.length, 17);
  assert.equal(layout('compact').visible.length, 7);
  assert.equal(layout('compact').hasCustom, true);
  assert.deepEqual(visibleKeys(layout('custom')), ['date', 'program', 'status']);
});

test('pilihan kolom tersimpan dibatasi oleh hak akses saat ini', () => {
  const preference = { mode: 'custom', custom: ['brand', 'invoice', 'documents'] };
  const master = programColumns({ master: true }, preference);
  const finance = programColumns({ finance: true }, preference);
  assert.deepEqual(visibleKeys(master), ['brand', 'documents']);
  assert.deepEqual(visibleKeys(finance), ['invoice', 'documents']);
  assert.ok(!master.available.some(column => column.access === 'finance'));
  assert.ok(!finance.available.some(column => column.access === 'master'));
});

test('kembali ke tampilan ringkas bila pilihan rusak atau tidak lagi diizinkan', () => {
  for (const custom of [[], null, 'brand', ['invoice', 'brand'], ['obsolete']]) {
    const layout = programColumns({}, { mode: 'custom', custom });
    assert.equal(layout.mode, 'compact');
    assert.deepEqual(visibleKeys(layout), ['program', 'documents', 'status', 'actions']);
  }
});
