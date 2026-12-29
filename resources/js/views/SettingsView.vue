<template>
  <div class="space-y-5 max-w-5xl mx-auto">
    <!-- Header -->
    <div class="mb-7">
      <h1 class="page-title text-neutral-900 dark:text-slate-100">
        Pengaturan Sistem
      </h1>
      <p class="text-neutral-600 dark:text-slate-400 mt-1">
        Atur parameter pajak, kepatuhan audit, dan tampilan arsip.
      </p>
    </div>

    <!-- Section: Tampilan & Tema (Dark Mode / Light Mode) -->
    <div class="bg-white dark:bg-[#111827] rounded-xl border border-neutral-200 dark:border-slate-800 overflow-hidden">
      <div class="p-5 border-b border-neutral-200 dark:border-slate-800">
        <h3 class="text-base font-semibold text-neutral-900 dark:text-slate-100">
          Tema & Tampilan Antarmuka
        </h3>
        <p class="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
          Pilih preferensi mode tampilan yang nyaman untuk mata saat bekerja
        </p>
      </div>
      <div class="p-5">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- Light Mode Option -->
          <button
            type="button"
            class="flex cursor-pointer items-center gap-3 rounded-lg border p-3.5 text-left text-ui transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            :class="!isDark
              ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/20 ring-1 ring-blue-600'
              : 'border-neutral-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-neutral-50/50 dark:bg-slate-900/40'"
            :aria-pressed="!isDark"
            @click="setTheme(false)"
          >
            <PhSun class="size-5 shrink-0" aria-hidden="true" />
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between">
                <span class="font-medium text-sm text-neutral-900 dark:text-slate-100">Mode terang</span>
                <PhCheck v-if="!isDark" class="size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              </div>
              <p class="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
                Latar putih dengan teks gelap
              </p>
            </div>
          </button>

          <!-- Dark Mode Option -->
          <button
            type="button"
            class="flex cursor-pointer items-center gap-3 rounded-lg border p-3.5 text-left text-ui transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            :class="isDark
              ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/40 ring-1 ring-blue-600'
              : 'border-neutral-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-neutral-50/50 dark:bg-slate-900/40'"
            :aria-pressed="isDark"
            @click="setTheme(true)"
          >
            <PhMoon class="size-5 shrink-0" aria-hidden="true" />
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between">
                <span class="font-medium text-sm text-neutral-900 dark:text-slate-100">Mode gelap</span>
                <PhCheck v-if="isDark" class="size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              </div>
              <p class="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
                Latar gelap dengan teks terang
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>

    <!-- Section 1: Tax Rate Configuration -->
    <div class="bg-white dark:bg-[#111827] rounded-xl border border-neutral-200 dark:border-slate-800 overflow-hidden">
      <div class="p-5 border-b border-neutral-200 dark:border-slate-800">
        <h3 class="text-base font-semibold text-neutral-900 dark:text-slate-100">
          Parameter Tarif PPN & Aturan Perpajakan
        </h3>
        <p class="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
          Pengaturan default perhitungan otomatis Pajak Pertambahan Nilai pada tagihan program SCM
        </p>
      </div>
      <div class="p-5 space-y-4 text-xs">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div>
            <label class="text-ui font-medium text-neutral-900 dark:text-slate-100 block">Tarif Standar PPN (%)</label>
            <span class="text-neutral-600 dark:text-slate-400">Sesuai UU HPP No. 7 Tahun 2021</span>
          </div>
          <div class="sm:col-span-2 max-w-xs">
            <KumoSelect v-model="taxRate" label="Tarif standar PPN" :options="taxRates" class="w-full" />
          </div>
        </div>

        <div class="border-t border-neutral-200 dark:border-slate-800 pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div>
            <label class="text-ui font-medium text-neutral-900 dark:text-slate-100 block">Validasi Kode Faktur Pajak</label>
            <span class="text-neutral-600 dark:text-slate-400">Format 16 digit e-Faktur DJP</span>
          </div>
          <div class="sm:col-span-2">
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#15803D] dark:text-emerald-300 rounded border border-[#BBF7D0] dark:border-emerald-800/60 font-medium">
              Aktif - Format 010.xxx-xx.xxxxxxxx
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Section 2: Document Compliance Rules -->
    <div class="bg-white dark:bg-[#111827] rounded-xl border border-neutral-200 dark:border-slate-800 overflow-hidden">
      <div class="p-5 border-b border-neutral-200 dark:border-slate-800">
        <h3 class="text-base font-semibold text-neutral-900 dark:text-slate-100">
          Syarat Kepatuhan Dokumen (Audit Checklist)
        </h3>
        <p class="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
          3 Dokumen wajib yang menjadi tolok ukur kesiapan audit eksternal & internal
        </p>
      </div>
      <div class="p-5 divide-y divide-neutral-200 dark:divide-slate-800 text-xs">
        <div class="py-4 flex items-center justify-between gap-3">
          <div>
            <p class="text-ui font-medium text-neutral-900 dark:text-slate-100">1. Commercial Invoice</p>
            <p class="text-neutral-600 dark:text-slate-400">Bukti tagihan resmi dari supplier berbadan hukum lengkap dengan rincian termin.</p>
          </div>
          <span class="px-2 py-0.5 rounded bg-neutral-100 dark:bg-slate-800 text-neutral-900 dark:text-slate-300 border border-neutral-200 dark:border-slate-700">Wajib</span>
        </div>
        <div class="py-4 flex items-center justify-between gap-3">
          <div>
            <p class="text-ui font-medium text-neutral-900 dark:text-slate-100">2. Faktur Pajak (e-Faktur DJP)</p>
            <p class="text-neutral-600 dark:text-slate-400">Faktur pajak masukan yang telah diapprove dan terekonsiliasi dengan DJP Online.</p>
          </div>
          <span class="px-2 py-0.5 rounded bg-neutral-100 dark:bg-slate-800 text-neutral-900 dark:text-slate-300 border border-neutral-200 dark:border-slate-700">Wajib</span>
        </div>
        <div class="py-4 flex items-center justify-between gap-3">
          <div>
            <p class="text-ui font-medium text-neutral-900 dark:text-slate-100">3. Memo / DO Perjanjian Kerjasama</p>
            <p class="text-neutral-600 dark:text-slate-400">Surat perintah kerja, delivery order (DO), purchase order, atau dasar hukum pengadaan barang/jasa SCM.</p>
          </div>
          <span class="px-2 py-0.5 rounded bg-neutral-100 dark:bg-slate-800 text-neutral-900 dark:text-slate-300 border border-neutral-200 dark:border-slate-700">Wajib</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import KumoSelect from '@/components/ui/KumoSelect.vue';
import { PhCheck, PhMoon, PhSun } from '@phosphor-icons/vue';

import { ref } from 'vue';
import { useDark } from '@vueuse/core';

const taxRate = ref('11');
const taxRates = [
  { value: '11', label: '11% (Tarif Berlaku Saat Ini)' },
  { value: '12', label: '12% (Kesiapan Penyesuaian Regulasi Baru)' },
];

const isDark = useDark({
  storageKey: 'scm_taxvault_theme',
  valueDark: 'dark',
  valueLight: ''
});

function setTheme(val) {
  isDark.value = val;
}
</script>
