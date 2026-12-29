<template>
  <div class="space-y-3 select-none">
    <div class="mb-7">
      <h1 class="page-title text-neutral-900 dark:text-slate-100">History</h1>
      <p class="text-neutral-600 dark:text-slate-400 mt-0.5">Dokumen yang masuk ke arsip beserta hasilnya</p>
    </div>

    <div class="flex flex-col sm:flex-row gap-2">
      <label class="relative min-w-0 w-full sm:max-w-[450px]">
        <span class="sr-only">Cari berkas, program, nomor, atau pengunggah</span>
        <PhMagnifyingGlass aria-hidden="true" class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-500 dark:text-slate-400" />
        <input
          v-model="search"
          type="search"
          placeholder="Cari berkas, program, nomor, atau pengunggah"
          class="data-control toolbar-control w-full ps-9 placeholder:text-neutral-500 dark:placeholder:text-slate-400"
        />
      </label>
      <KumoSelect v-model="status" label="Status unggahan" :options="statusOptions" class="toolbar-control sm:shrink-0" />
      <KumoSelect v-model="source" label="Sumber unggahan" :options="sourceOptions" class="toolbar-control sm:shrink-0" />
    </div>

    <section class="bg-white dark:bg-[#111827] rounded-xl border border-neutral-200 dark:border-slate-800 overflow-hidden">
      <div class="history-list">
        <table class="data-table w-full table-fixed" aria-label="Riwayat unggahan dokumen">
          <thead>
            <tr>
              <th scope="col" class="w-32">Waktu</th>
              <th scope="col" class="w-[22%]">Berkas</th>
              <th scope="col">Program</th>
              <th scope="col" class="w-[24%]">Hasil</th>
              <th scope="col" class="w-[14%]">Oleh</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="log in logs" :key="log.id" class="history-row align-top wrap-anywhere">
              <td class="history-time whitespace-nowrap tabular-nums">
                <p>{{ formatDate(log.created_at) }}</p>
                <p class="mt-0.5 table-meta">{{ formatClock(log.created_at) }}</p>
              </td>
              <td class="history-file">
                <p class="text-neutral-950 dark:text-slate-200">{{ log.file_name }}</p>
                <p class="mt-0.5 table-meta">
                  {{ [TYPE[log.document_type], SOURCE[log.source]].filter(Boolean).join(' · ') }}
                </p>
              </td>
              <td class="history-program">
                <router-link
                  v-if="log.program"
                  :to="`/programs/${log.program.id}`"
                  class="block whitespace-normal wrap-anywhere font-normal text-inherit underline-offset-2 hover:underline focus-visible:underline"
                  :title="log.program.title"
                >
                  {{ log.program.title }}
                </router-link>
                <span v-else class="table-meta">-</span>
                <p v-if="log.program?.company_name" class="mt-0.5 table-meta">{{ log.program.company_name }}</p>
              </td>
              <td class="history-result">
                <p class="program-status" :class="STATUS[log.status]?.color || 'status-neutral'">
                  {{ STATUS[log.status]?.label || log.status }}
                </p>
                <p v-if="detail(log)" class="mt-0.5 table-meta">{{ detail(log) }}</p>
              </td>
              <td class="history-author">{{ log.uploaded_by || '-' }}</td>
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
        class="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-neutral-600 dark:text-slate-400"
      >
        <span>Halaman {{ meta.current_page }} dari {{ meta.last_page }} · {{ meta.total }} catatan</span>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="page-button"
            :disabled="loading || meta.current_page <= 1"
            @click="load(meta.current_page - 1)"
          >
            <PhCaretLeft aria-hidden="true" class="size-4" /><span class="sr-only">Sebelumnya</span>
          </button>
          <button
            type="button"
            class="page-button"
            :disabled="loading || meta.current_page >= meta.last_page"
            @click="load(meta.current_page + 1)"
          >
            <PhCaretRight aria-hidden="true" class="size-4" /><span class="sr-only">Berikutnya</span>
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import KumoSelect from '@/components/ui/KumoSelect.vue';
import { ref, watch, onMounted } from 'vue';
import { PhCaretLeft, PhCaretRight, PhMagnifyingGlass } from '@phosphor-icons/vue';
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
const statusOptions = [
  { value: '', label: 'Semua status' },
  ...Object.entries(STATUS).map(([value, meta]) => ({ value, label: meta.label })),
];
const sourceOptions = [
  { value: '', label: 'Semua sumber' },
  ...Object.entries(SOURCE).map(([value, label]) => ({ value, label })),
];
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

<style scoped>
.history-list {
  container-type: inline-size;
}

.history-row > td {
  padding-block: 0.75rem;
}

@container (width < 50rem) {
  table, tbody { display: block; }

  thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .history-row {
    display: grid;
    grid-template-columns: minmax(7rem, 1fr) minmax(0, 1fr);
    grid-template-areas: "program program" "file file" "result result" "time author";
    gap: 0.625rem;
    padding: 1rem;
  }

  .history-row + .history-row {
    border-top: 1px solid var(--table-border);
  }

  .data-table tbody .history-row > td {
    height: auto;
    min-width: 0;
    padding: 0;
    border: 0;
  }

  .history-program { grid-area: program; }
  .history-file { grid-area: file; }
  .history-result { grid-area: result; }
  .history-author { grid-area: author; text-align: right; }
  .history-time { grid-area: time; display: flex; flex-wrap: wrap; column-gap: 0.5rem; }
  .history-time p { margin: 0; }
  .history-time, .history-author { color: var(--table-muted); font-size: var(--text-xs); line-height: 1rem; }
}
</style>
