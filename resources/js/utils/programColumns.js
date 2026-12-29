const columns = [
  { key: 'date', label: 'Tanggal', classes: 'min-w-[105px]' },
  { key: 'program', label: 'Program', classes: 'min-w-[180px]', compact: true },
  { key: 'category', label: 'Kategori', access: 'master', classes: 'min-w-[110px]' },
  { key: 'brand', label: 'Brand', access: 'master', classes: 'min-w-[100px]' },
  { key: 'company', label: 'Company', access: 'master', classes: 'min-w-[145px]' },
  { key: 'warehouse', label: 'Kode Gudang', access: 'master', classes: 'min-w-[120px]' },
  { key: 'po', label: 'No. PO/SJ', access: 'master', classes: 'min-w-[125px]' },
  { key: 'supplier', label: 'Supplier', access: 'master', classes: 'min-w-[150px]', compact: true },
  { key: 'invoice', label: 'No. Invoice', access: 'finance', classes: 'min-w-[100px]' },
  { key: 'taxInvoice', label: 'Faktur Pajak', access: 'finance', classes: 'min-w-[130px]' },
  { key: 'dpp', label: 'DPP', access: 'finance', classes: 'text-right min-w-[90px]' },
  { key: 'ppn', label: 'PPN', access: 'finance', classes: 'text-right min-w-[85px]' },
  { key: 'total', label: 'Total Payment', access: 'finance', classes: 'text-right min-w-[125px]', compact: true, compactLabel: 'Invoice' },
  { key: 'payment', label: 'Status Payment', access: 'finance', classes: 'text-center min-w-[130px]', compact: true },
  { key: 'documents', label: 'Dokumen', classes: 'text-center min-w-[95px]', compact: true },
  { key: 'status', label: 'Status Dokumen', classes: 'text-center min-w-[100px]', compact: true },
  { key: 'actions', label: 'Aksi', classes: 'text-center sticky right-0 z-10', compact: true },
];

export function programColumns(access, preference) {
  const available = columns.filter(column => !column.access || access[column.access]);
  const keys = Array.isArray(preference?.custom) ? preference.custom : [];
  const custom = available.filter(column => keys.includes(column.key));
  const mode = preference?.mode === 'all' ? 'all'
    : preference?.mode === 'custom' && custom.length ? 'custom' : 'compact';
  const visible = mode === 'all' ? available
    : mode === 'custom' ? custom : available.filter(column => column.compact);

  return { available, mode, visible, hasCustom: custom.length > 0 };
}
