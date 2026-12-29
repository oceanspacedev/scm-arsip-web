<template>
  <div class="mb-3">
    <div class="flex flex-wrap items-center gap-2">
      <label class="relative min-w-0 flex-1 sm:max-w-[450px]">
        <span class="sr-only">Cari program, vendor, atau nomor invoice</span>
        <PhMagnifyingGlass aria-hidden="true" class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-500 dark:text-slate-400" />
        <input v-model="store.state.searchQuery" type="search" @input="emit('filter-change')"
          :placeholder="compact ? 'Cari arsip…' : 'Cari program, supplier, atau nomor invoice…'" class="data-control toolbar-control w-full ps-9 placeholder:text-neutral-500 dark:placeholder:text-slate-400" />
      </label>
      <DialogRoot>
        <DialogTrigger class="kumo-action kumo-action-lg ml-auto">
          <PhSlidersHorizontal class="size-4" aria-hidden="true" />
          Filter
          <span v-if="active.length" class="rounded-md bg-blue-50 px-1.5 py-0.5 text-xs font-medium tabular-nums text-blue-700 dark:bg-blue-950 dark:text-blue-300">{{ active.length }}</span>
        </DialogTrigger>
        <DialogPortal>
          <DialogOverlay class="fixed inset-0 z-50 bg-neutral-900/40 backdrop-blur-[2px] dark:bg-black/70" />
          <DialogContent class="kumo-dialog fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-hidden rounded-none outline-none sm:inset-y-3 sm:right-3 sm:rounded-xl">
            <header class="flex shrink-0 items-start justify-between gap-3 border-b border-neutral-200 px-5 py-4 dark:border-slate-700">
              <div>
                <DialogTitle class="text-base font-semibold tracking-tight">Filter program</DialogTitle>
                <DialogDescription class="mt-1 text-xs text-neutral-600 dark:text-slate-400">Pilih satu atau beberapa opsi di setiap filter.</DialogDescription>
              </div>
              <DialogClose aria-label="Tutup filter" class="kumo-action kumo-ghost -mt-1 -mr-2 size-8 px-0">
                <PhX aria-hidden="true" class="size-4" />
              </DialogClose>
            </header>
            <div class="grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-4 overflow-y-auto overscroll-contain p-5">
              <SearchableFilter v-for="field in fields" :key="field.key"
                v-model="store.state[field.key]" multiple @update:model-value="emit('filter-change')" :label="field.label" :options="field.options"
                :class="field.half ? 'max-[380px]:col-span-2' : 'col-span-2'" />
            </div>
            <footer class="kumo-dialog-actions justify-between gap-2">
              <button type="button" :disabled="!active.length" @click="resetFilters(fields)"
                class="kumo-action kumo-action-lg">Reset filter</button>
              <DialogClose class="btn-save tabular-nums">
                Lihat {{ filteredPrograms.length }} program
              </DialogClose>
            </footer>
          </DialogContent>
        </DialogPortal>
      </DialogRoot>
      <slot name="columns" />
    </div>
    <div v-if="active.length" class="mt-2.5 flex flex-wrap items-center gap-2">
      <button v-for="chip in active" :key="`${chip.key}:${chip.value}`" type="button"
        :aria-label="'Hapus filter ' + chip.label + ' ' + chip.valueLabel"
        :title="chip.label + ' · ' + chip.valueLabel"
        class="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-md border border-neutral-200 bg-neutral-50 px-2 py-1 text-xs text-neutral-800 hover:bg-neutral-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        @click="removeFilterValue(chip)">
        <span class="min-w-0 text-left wrap-anywhere">{{ chip.label }} · {{ chip.valueLabel }}</span>
        <PhX class="size-3.5 shrink-0" aria-hidden="true" />
      </button>
      <button type="button" class="cursor-pointer px-1 text-xs text-blue-700 hover:underline dark:text-blue-300" @click="resetFilters(fields)">Reset filter</button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useMediaQuery } from '@vueuse/core';
import { PhSlidersHorizontal, PhMagnifyingGlass, PhX } from '@phosphor-icons/vue';
import {
  DialogRoot, DialogTrigger, DialogPortal, DialogContent, DialogOverlay,
  DialogTitle, DialogDescription, DialogClose,
} from 'reka-ui';
import SearchableFilter from '../ui/SearchableFilter.vue';
import { useTaxStore, getProgramYear } from '../../store/taxStore';
import { paymentStatus, paymentStatusOptions } from '../../utils/paymentStatus';

const store = useTaxStore();
const emit = defineEmits(['filter-change']);
const compact = useMediaQuery('(max-width: 639px)');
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

const active = computed(() => fields.value.flatMap(field => {
  const allVal = field.options[0]?.value;
  const raw = store.state[field.key];
  const values = Array.isArray(raw)
    ? raw.filter(v => v && v !== allVal)
    : (raw && raw !== allVal ? [raw] : []);
  return values.map(value => ({
    key: field.key,
    value,
    label: field.label,
    valueLabel: field.options.find(option => option.value === value)?.label ?? value,
  }));
}));

function removeFilterValue(chip) {
  emit('filter-change');
  const raw = store.state[chip.key];
  if (Array.isArray(raw)) {
    store.state[chip.key] = raw.filter(v => v !== chip.value);
  } else {
    store.state[chip.key] = [];
  }
}

function resetFilters(filters) {
  emit('filter-change');
  for (const field of filters) store.state[field.key] = [];
}
</script>
