import { getProgramMonthNumber } from '../store/taxStore.js';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function monthlyTotals(programs) {
  const data = months.map(month => ({ month, count: 0, invoice: 0, dpp: 0, ppn: 0 }));
  for (const program of programs) {
    const index = getProgramMonthNumber(program.program_date || program.due_date) - 1;
    const row = data[index];
    if (!row) continue;
    row.count++;
    row.invoice += Number(program.total_invoice) || 0;
    row.dpp += Number(program.dpp) || 0;
    row.ppn += Number(program.ppn) || 0;
  }
  return data;
}

export function supplierRanking(programs) {
  const amounts = new Map();
  for (const program of programs) {
    const name = program.supplier?.trim() || 'Lainnya';
    amounts.set(name, (amounts.get(name) || 0) + (Number(program.total_invoice) || 0));
  }
  return Array.from(amounts, ([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

// Pilih interval bulat yang mengikuti rentang nilai seri yang sedang dilihat.
export function chartScale(values) {
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const target = Math.max(1, (max - min) / 4);
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step = Math.ceil([1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n => n * magnitude >= target) * magnitude);
  const bottom = Math.floor(min / step) * step;
  const top = Math.max(bottom + step * 4, Math.ceil(max / step) * step);
  const ticks = Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => top - i * step);
  const size = Math.max(top, -bottom);
  const [divisor, unit] = size >= 1e9 ? [1e9, 'miliar rupiah'] :
    size >= 1e6 ? [1e6, 'juta rupiah'] : size >= 1e3 ? [1e3, 'ribu rupiah'] : [1, 'rupiah'];
  return { top, bottom, ticks, divisor, unit };
}

// Data simulasi hanya dibuat di memori untuk dashboard, tanpa ID atau referensi berkas asli.
export function examplePrograms(year) {
  const suppliers = [
    'PT Aruna Distribusi', 'PT Cakra Niaga', 'PT Lintas Seluler',
    'PT Sinar Retail', 'CV Karya Sentosa', 'PT Pilar Digital',
  ];
  const monthlyDpp = [104, 148, 125, 191, 165, 230, 178, 215, 262, 224, 315, 280];
  const types = ['invoice', 'faktur_pajak', 'mou'];
  const offset = Number(year) % 3;
  return monthlyDpp.flatMap((_, month) => suppliers.map((supplier, i) => {
    const weight = [29, 23, 18, 14, 10, 6][i];
    const dpp = monthlyDpp[(month + offset) % 12] * (100 - offset * 12) * weight * 100;
    const ppn = (month + i + offset) % 5 === 0 ? 0 : Math.round(dpp * 0.11);
    const status = (month * 5 + i * 7 + offset) % 12;
    const documentCount = status < 9 ? 3 : status === 11 ? 0 : status - 8;
    return {
      supplier, dpp, ppn, total_invoice: dpp + ppn,
      program_date: `${year}-${String(month + 1).padStart(2, '0')}-${10 + i}`,
      documents: types.slice(0, documentCount).map(document_type => ({ document_type })),
    };
  }));
}
