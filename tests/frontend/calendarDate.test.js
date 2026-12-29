import { test } from 'node:test';
import assert from 'node:assert/strict';
import { displayDate, readDate } from '../../resources/js/utils/calendarDate.js';

test('kolom tanggal menampilkan hari lebih dulu dan mengembalikan ISO tanpa menggeser hari', () => {
  for (const iso of ['2026-01-01', '2024-02-29', '2026-12-31']) {
    assert.equal(readDate(displayDate(readDate(iso))).toString(), iso);
  }
  assert.equal(displayDate(readDate('2026-12-29')), '29/12/2026');
  for (const text of ['1/2/2026', '01-02-2026', '01022026', '2026-02-01']) {
    assert.equal(readDate(text).toString(), '2026-02-01');
  }
});

test('tanggal kosong atau tidak valid tidak berubah menjadi tanggal lain', () => {
  assert.equal(displayDate(undefined), '');
  for (const text of [null, undefined, '', '29/02/2026', '31/04/2026', '00/12/2026', '01/13/2026', '12/01', '0000-01-01']) {
    assert.equal(readDate(text), undefined);
  }
});
