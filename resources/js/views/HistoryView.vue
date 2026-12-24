<template>
  <div class="space-y-4 select-none">
    <div>
      <h1 class="page-title text-slate-900 dark:text-slate-100">History</h1>
      <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Dokumen yang masuk ke arsip beserta hasilnya</p>
    </div>

    <div class="flex flex-col sm:flex-row gap-2">
      <label class="relative min-w-0 w-full sm:max-w-sm">
        <span class="sr-only">Cari berkas, program, nomor, atau pengunggah</span>
        <Search aria-hidden="true" class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 stroke-[1.5] text-neutral-500 dark:text-slate-400" />
        <input
          v-model="search"
          type="search"
          placeholder="Cari berkas, program, nomor, atau pengunggah"
          class="data-control w-full ps-9 placeholder:text-neutral-500 dark:placeholder:text-slate-400"
        />
      </label>
      <select
        v-model="status"
        aria-label="Status unggahan"
        class="data-control sm:shrink-0"
      >
        <option value="">Semua status</option>
        <option v-for="(meta, key) in STATUS" :key="key" :value="key">{{ meta.label }}</option>
      </select>
      <select
        v-model="source"
        aria-label="Sumber unggahan"
        class="data-control sm:shrink-0"
      >
        <option value="">Semua sumber</option>
        <option v-for="(label, key) in SOURCE" :key="key" :value="key">{{ label }}</option>
      </select>
    </div>

    <section class="bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table min-w-[760px]">
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Berkas</th>
              <th>Program</th>
              <th>Hasil</th>
              <th>Oleh</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="log in logs" :key="log.id" class="align-top">
              <td class="whitespace-nowrap tabular-nums">
                <p>{{ formatDate(log.created_at) }}</p>
                <p class="mt-0.5 table-meta">{{ formatClock(log.created_at) }}</p>
              </td>
              <td class="max-w-[320px]">
                <!-- Tidak dipotong satu baris: nama berkas sering berawalan sama, bagian pembedanya di ujung -->
                <p class="line-clamp-3 break-words text-slate-800 dark:text-slate-200" :title="log.file_name">{{ log.file_name }}</p>
                <p class="mt-0.5 table-meta">
                  {{ [TYPE[log.document_type], SOURCE[log.source]].filter(Boolean).join(' · ') }}
                </p>
              </td>
              <td class="max-w-[260px]">
                <router-link
                  v-if="log.program"
                  :to="`/programs/${log.program.id}`"
                  class="block truncate font-normal text-inherit hover:underline underline-offset-2"
                  :title="log.program.title"
                >
                  {{ log.program.title }}
                </router-link>
                <span v-else class="table-meta">-</span>
                <p v-if="log.program?.company_name" class="mt-0.5 truncate table-meta">{{ log.program.company_name }}</p>
              </td>
              <td class="max-w-[300px]">
                <p class="program-status" :class="STATUS[log.status]?.color || 'status-neutral'">
                  {{ STATUS[log.status]?.label || log.status }}
                </p>
                <p v-if="detail(log)" class="mt-0.5 table-meta">{{ detail(log) }}</p>
              </td>
              <td class="whitespace-nowrap">{{ log.uploaded_by || '-' }}</td>
            </tr>

            <tr v-if="logs.length === 0">
              <td colspan="5" class="text-center">
                {{ loading ? 'Memuat…' : 'Belum ada dokumen yang masuk.' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        v-if="meta.last_page > 1"
        class="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400"
      >
        <span>Halaman {{ meta.current_page }} dari {{ meta.last_page }} · {{ meta.total }} catatan</span>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="h-7 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="loading || meta.current_page <= 1"
            @click="load(meta.current_page - 1)"
          >
            Sebelumnya
          </button>
          <button
            type="button"
            class="h-7 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="loading || meta.current_page >= meta.last_page"
            @click="load(meta.current_page + 1)"
          >
            Berikutnya
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import { Search } from '@lucide/vue';
import { watchDebounced } from '@vueuse/core';
import { useTaxStore } from '../store/taxStore';
import { useDocumentUploadQueue } from '../store/documentUploadQueue';

const STATUS = {
  matched: { label: 'Masuk', color: 'status-green' },
  duplicate: { label: 'Sudah ada', color: 'status-blue' },
  review: { label: 'Perlu dipilih', color: 'status-amber' },
  failed: { label: 'Gagal', color: 'status-red' },
  skipped: { label: 'Dilewati', color: 'status-neutral' }
};
const SOURCE = { auto: 'Unggah otomatis', manual: 'Unggah manual', whms: 'WHMS' };
const TYPE = { invoice: 'Invoice', faktur_pajak: 'Faktur Pajak', mou: 'Memo/DO' };

const store = useTaxStore();
const { counts } = useDocumentUploadQueue();

const logs = ref([]);
const meta = ref({ current_page: 1, last_page: 1, total: 0 });
const loading = ref(false);
const search = ref('');
const status = ref('');
const source = ref('');

async function load(page = 1) {
  loading.value = true;
  try {
    const result = await store.fetchDocumentLogs({ status: status.value, source: source.value, q: search.value.trim(), page });
    if (result) {
      logs.value = result.logs;
      meta.value = result.meta;
    }
  } finally {
    loading.value = false;
  }
}

watch([status, source], () => load(1));
watchDebounced(search, () => load(1), { debounce: 300 });
// Unggahan di latar belakang yang selesai langsung terlihat di sini
watch(() => counts.value.finished + (counts.value.review || 0), () => load(meta.value.current_page));

onMounted(() => load(1));

function detail(log) {
  if (log.status !== 'matched') return log.message;
  const number = log.number && `${log.document_type === 'faktur_pajak' ? 'No. Faktur' : 'No. Invoice'} ${log.number}`;
  return [log.reason, number !== log.reason && number].filter(Boolean).join(' · ');
}

function formatDate(value) {
  return value ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)) : '-';
}

function formatClock(value) {
  return value ? new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(new Date(value)) : '';
}
</script>
