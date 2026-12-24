import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { chartScale, examplePrograms, monthlyTotals, supplierRanking } = await import('../../resources/js/utils/dashboard.js');
const { summarizeDashboard } = await import('../../resources/js/store/taxStore.js');

test('rekap 12 bulan mencakup November dan Desember serta mengabaikan tanggal kosong', () => {
  const rows = monthlyTotals([
    { program_date: '02-11-2025', total_invoice: 500 },
    { program_date: '2025-12-24', dpp: '100', ppn: 11, total_invoice: 111 },
    { due_date: '2026-12-01', dpp: 200, ppn: 22, total_invoice: 222 },
    { total_invoice: 900 },
  ]);
  assert.equal(rows.length, 12);
  assert.equal(rows[10].invoice, 500);
  assert.deepEqual(rows[11], { month: 'Des', count: 2, invoice: 333, dpp: 300, ppn: 33 });
  assert.equal(rows.reduce((sum, row) => sum + row.invoice, 0), 833);
});

test('nilai kecil, nol, dan miliaran mendapatkan sumbu yang sesuai', () => {
  for (const value of [0, 45, 26000, 31000000, 1920000000]) {
    const { ticks, top, bottom } = chartScale([0, value]);
    assert.ok(top > bottom && top >= value);
    if (value) assert.ok(top <= value * 1.5);
    assert.equal(ticks.at(-1), 0);
  }
});

test('enam supplier dan seluruh bulan pada simulasi konsisten dengan ringkasan dashboard', () => {
  const programs = examplePrograms('2026');
  const summary = summarizeDashboard(programs);
  const suppliers = supplierRanking(programs);
  assert.equal(programs.length, 72);
  assert.equal(summary.lengkapCount, 54);
  assert.equal(suppliers.length, 6);
  assert.equal(suppliers.reduce((sum, s) => sum + s.value, 0), summary.totalInvoice);
  assert.equal(summary.totalInvoice, summary.totalDpp + summary.totalPpn);
  assert.ok(monthlyTotals(programs).every(row => row.count === 6 && row.invoice > 0));
  assert.notDeepEqual(monthlyTotals(programs), monthlyTotals(examplePrograms('2025')));
});
