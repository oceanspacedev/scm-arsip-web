<template>
  <div class="border-b border-neutral-200 px-4 py-3 dark:border-slate-800">
    <div class="flex flex-wrap items-center gap-2">
      <label class="relative min-w-0 flex-1 sm:max-w-80">
        <span class="sr-only">Cari program, vendor, atau nomor invoice</span>
        <Search aria-hidden="true" class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 stroke-[1.5] text-neutral-500 dark:text-slate-400" />
        <input v-model="store.state.searchQuery" type="search" @input="emit('filter-change')"
          :placeholder="compact ? 'Cari arsip…' : 'Cari program, vendor, no. invoice'" class="data-control w-full ps-9 placeholder:text-neutral-500 dark:placeholder:text-slate-400" />
      </label>
      <DialogRoot>
        <DialogTrigger class="data-control inline-flex cursor-pointer items-center gap-2 hover:bg-neutral-50 dark:hover:bg-slate-700">
          <ListFilter class="size-4" aria-hidden="true" />
          Filter
          <span v-if="active.length" class="rounded-full bg-[#198754] px-1.5 text-xs text-white">{{ active.length }}</span>
        </DialogTrigger>
        <DialogPortal>
          <DialogOverlay class="fixed inset-0 z-50 bg-slate-950/25 dark:bg-black/50" />
          <DialogContent class="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white text-slate-900 shadow-xl dark:bg-[#111827] dark:text-slate-100">
            <header class="flex items-center justify-between border-b px-5 py-4">
              <div>
                <DialogTitle class="text-base font-semibold">Filter program</DialogTitle>
                <DialogDescription class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Hasil diperbarui setiap kali pilihan berubah.</DialogDescription>
              </div>
              <DialogClose aria-label="Tutup filter" class="cursor-pointer rounded-md p-2 hover:bg-neutral-100 dark:hover:bg-slate-800">
                <X class="size-5" />
              </DialogClose>
            </header>
            <div class="grid flex-1 auto-rows-min grid-cols-2 gap-4 overflow-y-auto p-5 [&_.filter-field>span]:normal-case [&_.filter-field>span]:font-medium">
              <SearchableFilter v-for="field in fields" :key="field.key"
                v-model="store.state[field.key]" @update:model-value="emit('filter-change')" :label="field.label" :options="field.options"
                :class="field.half ? '' : 'col-span-2'" />
            </div>
            <footer class="flex items-center justify-between gap-3 border-t px-5 py-4">
              <button type="button" :disabled="!active.length" @click="resetFilters(fields)"
                class="cursor-pointer text-sm font-medium hover:underline disabled:cursor-default disabled:opacity-40">Reset filter</button>
              <DialogClose class="cursor-pointer rounded-lg bg-[#198754] px-4 py-2 text-sm font-medium text-white hover:bg-[#157347]">
                Lihat {{ filteredSummary.count }} program
              </DialogClose>
            </footer>
          </DialogContent>
        </DialogPortal>
      </DialogRoot>
      <slot name="columns" />
      <label class="ml-auto hidden items-center gap-2 text-xs text-neutral-600 sm:flex dark:text-slate-300">
        <span class="hidden lg:inline">Baris per halaman</span>
        <span class="lg:hidden">Baris</span>
        <select v-model.number="itemsPerPage" class="data-control">
          <option v-for="size in [10, 15, 25, 50, 100]" :key="size" :value="size">{{ size }}</option>
        </select>
      </label>
    </div>
    <div v-if="active.length" class="mt-2.5 flex flex-wrap items-center gap-2">
      <button v-for="field in active" :key="field.key" type="button"
        :aria-label="'Hapus filter ' + field.label + ' ' + field.valueLabel"
        class="inline-flex max-w-full cursor-pointer items-center gap-1 rounded-md border bg-neutral-50 px-2 py-1 text-xs hover:bg-neutral-100 dark:bg-slate-800 dark:hover:bg-slate-700"
        @click="resetFilters([field])">
        <span class="truncate">{{ field.label }} · {{ field.valueLabel }}</span>
        <X class="size-3.5 shrink-0" aria-hidden="true" />
      </button>
      <button type="button" class="cursor-pointer px-1 text-xs text-blue-700 hover:underline dark:text-blue-300" @click="resetFilters(fields)">Reset filter</button>
    </div>
    <div class="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs tabular-nums text-neutral-600 dark:text-slate-300 [&_strong]:font-medium [&_strong]:text-neutral-900 dark:[&_strong]:text-slate-100">
      <span aria-live="polite"><strong>{{ filteredSummary.count }}</strong> program</span>
      <template v-if="canViewFinanceColumns">
        <span>Total Invoice <strong>{{ formatRupiah(filteredSummary.totalInvoice) }}</strong></span>
        <span>DPP <strong>{{ formatRupiah(filteredSummary.totalDpp) }}</strong></span>
        <span>PPN <strong>{{ formatRupiah(filteredSummary.totalPpn) }}</strong></span>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useMediaQuery } from '@vueuse/core';
import { ListFilter, Search, X } from '@lucide/vue';
import {
  DialogRoot, DialogTrigger, DialogPortal, DialogContent, DialogOverlay,
  DialogTitle, DialogDescription, DialogClose,
} from 'reka-ui';
import SearchableFilter from '../ui/SearchableFilter.vue';
import { useTaxStore, formatRupiah, getProgramYear } from '../../store/taxStore';
import { paymentStatus, paymentStatusOptions } from '../../utils/paymentStatus';

const store = useTaxStore();
const emit = defineEmits(['filter-change']);
const compact = useMediaQuery('(max-width: 639px)');
const itemsPerPage = defineModel('itemsPerPage', { type: Number, required: true });
const canViewMasterColumns = store.canViewMasterColumns;
const canViewFinanceColumns = store.canViewFinanceColumns;
const filteredPrograms = store.filteredPrograms;

function allOption(name, value = 'all') {
  return { value, label: "Semua " + name };
}

function listOptions(name, values, defaultValue) {
  const allLabel = `Semua ${name}`;
  return [
    allOption(name, defaultValue),
    ...values.filter(value => value && value !== allLabel).map(value => ({ value, label: value })),
  ];
}

const categoryOptions = computed(() => listOptions('Kategori', store.categoriesList.value, 'Semua Kategori'));
const brandOptions = computed(() => listOptions('Brand', store.brandsList.value));
const companyOptions = computed(() => listOptions('Company', store.companiesList.value));
const supplierOptions = computed(() => listOptions('Supplier', store.suppliersList.value));
const yearOptions = computed(() => {
  const years = new Set(store.programs.value.map(p => getProgramYear(p.program_date || p.due_date)));
  return listOptions('Tahun', [...years].sort().reverse());
});
const monthOptions = [allOption('Bulan'), ...store.monthsList.filter(month => month.value !== 'all')];

const statusOptions = [
  allOption('Status'),
  { value: 'Dokumen Lengkap', label: 'Dokumen Lengkap' },
  { value: 'sebagian', label: 'Sebagian' },
  { value: 'Terverifikasi Pajak', label: 'Terverifikasi Pajak' },
  { value: 'Kurang Faktur Pajak', label: 'Kurang Faktur Pajak' },
  { value: 'Kurang Memo/DO', label: 'Kurang Memo/DO' },
  { value: 'Kurang Invoice', label: 'Kurang Invoice' },
  { value: 'Belum Ada Dokumen', label: 'Belum Ada Dokumen' },
];

const paymentOptions = computed(() => [
  allOption('Status Payment'),
  ...paymentStatusOptions(store.masterPaymentStatuses.value).map(({ value }) => paymentStatus(value)),
]);

const fields = computed(() => [
  { key: 'selectedStatus', label: 'Status Dokumen', options: statusOptions },
  ...(canViewFinanceColumns.value ? [
    { key: 'selectedPaymentStatus', label: 'Status Payment', options: paymentOptions.value },
  ] : []),
  { key: 'selectedProgramYear', label: 'Tahun', options: yearOptions.value, half: true },
  { key: 'selectedMonth', label: 'Bulan', options: monthOptions, half: true },
  ...(canViewMasterColumns.value ? [
    { key: 'selectedCategory', label: 'Kategori', options: categoryOptions.value },
    { key: 'selectedBrand', label: 'Brand', options: brandOptions.value },
    { key: 'selectedCompany', label: 'Company', options: companyOptions.value },
    { key: 'selectedSupplier', label: 'Supplier', options: supplierOptions.value },
  ] : []),
]);

const active = computed(() => fields.value
  .filter(field => store.state[field.key] !== field.options[0].value)
  .map(field => ({
    ...field,
    valueLabel: field.options.find(option => option.value === store.state[field.key])?.label ?? store.state[field.key],
  })));

function resetFilters(filters) {
  emit('filter-change');
  for (const field of filters) store.state[field.key] = field.options[0].value;
}

// Summary numbers based on filtered programs
const filteredSummary = computed(() => {
  let totalInvoice = 0;
  let totalDpp = 0;
  let totalPpn = 0;

  filteredPrograms.value.forEach(p => {
    totalInvoice += Number(p.total_invoice) || 0;
    totalDpp += Number(p.dpp) || 0;
    totalPpn += Number(p.ppn) || 0;
  });

  return {
    count: filteredPrograms.value.length,
    totalInvoice,
    totalDpp,
    totalPpn,
  };
});
</script>
