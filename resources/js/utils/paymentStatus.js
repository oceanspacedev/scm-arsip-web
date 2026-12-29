const statuses = [
  { value: 'WAITING PAYMENT', label: 'Waiting Payment', color: 'status-amber' },
  { value: 'cbd', label: 'CBD', master: 'CBD (Cash Before Delivery)', color: 'status-blue' },
  { value: 'tempo', label: 'Tempo', color: 'status-violet' },
  { value: 'PAID', label: 'Paid', master: 'Paid (Lunas)', color: 'status-green' },
];

const byName = new Map();
for (const status of statuses) {
  byName.set(status.label.toLowerCase(), status);
  if (status.master) byName.set(status.master.toLowerCase(), status);
}
byName.set('lunas', byName.get('paid'));

export function paymentStatus(status) {
  const name = String(status ?? '').trim() || 'Waiting Payment';
  return byName.get(name.toLowerCase()) ?? { value: name, label: name, color: 'status-neutral' };
}

export function paymentStatusOptions(master, current) {
  const labels = master.length ? master : statuses.map(s => s.master || s.label);
  const options = new Map();
  for (const label of labels) {
    const { value } = paymentStatus(label);
    if (!options.has(value)) options.set(value, { value, label });
  }
  const list = [...options.values()];
  const { value, label } = paymentStatus(current);
  if (current && !options.has(value)) list.unshift({ value, label });
  return list;
}
