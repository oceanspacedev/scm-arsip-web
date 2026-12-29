import { parseDate } from '@internationalized/date';

// Gunakan tanggal kalender tanpa konversi zona waktu. Model formulir tetap ISO.
export function readDate(value) {
  const text = value?.trim();
  if (!text) return undefined;
  const parts = text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/)
    ?? text.match(/^(\d{2})(\d{2})(\d{4})$/);
  const iso = parts
    ? `${parts[3]}-${parts[2].padStart(2, '0')}-${parts[1].padStart(2, '0')}`
    : text;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso.startsWith('0000')) return undefined;
  try {
    return parseDate(iso);
  } catch {
    return undefined;
  }
}

export function displayDate(date) {
  return date ? date.toString().split('-').reverse().join('/') : '';
}
