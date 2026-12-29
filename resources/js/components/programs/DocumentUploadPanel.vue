<template>
  <!-- Progres unggah invoice & faktur pajak di latar belakang: tampil di semua halaman selama antrean berisi -->
  <section
    v-if="queue.items.length > 0"
    class="fixed bottom-4 right-4 z-40 w-[min(400px,calc(100vw-2rem))] rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-lg text-xs"
  >
    <div class="space-y-2 px-4 py-3.5">
      <UploadProgress v-if="queue.isProcessing" label="Memproses dokumen"
        :completed="counts.finished + (counts.review || 0)" :total="counts.total" />
      <p v-else class="text-sm font-medium text-neutral-900 dark:text-slate-100">Hasil unggahan</p>
      <div class="flex flex-wrap items-center gap-1.5">
        <p role="status" class="min-w-28 flex-1 text-xs text-neutral-600 dark:text-slate-400">{{ headline }}</p>
        <button
          type="button"
          class="kumo-action kumo-action-sm"
          :aria-expanded="expanded"
          @click="expanded = !expanded"
        >
          {{ expanded ? 'Sembunyikan' : 'Lihat' }}
        </button>
        <button
          v-if="isAllFinished"
          type="button"
          class="kumo-action kumo-ghost -mr-1 size-8 px-0"
          aria-label="Tutup"
          @click="close"
        >
          <PhX aria-hidden="true" class="size-4" />
        </button>
      </div>
    </div>

    <ul
      v-if="expanded"
      class="max-h-[55vh] overflow-y-auto border-t border-slate-100 dark:border-slate-800 divide-y divide-neutral-200 dark:divide-slate-800"
    >
      <li v-for="item in queue.items" :key="item.key" class="px-4 py-2.5">
        <div class="flex items-start justify-between gap-2">
          <p class="min-w-0 wrap-anywhere text-ui font-medium text-slate-800 dark:text-slate-200">{{ item.file.name }}</p>
          <span class="program-status shrink-0" :class="item.saving ? 'status-blue' : uploadStates[item.status].color">
            {{ item.saving ? 'Menyimpan' : uploadStates[item.status].label }}
          </span>
        </div>

        <p class="mt-1 flex items-start gap-1.5 text-xs text-neutral-600 dark:text-slate-400">
          <span class="min-w-0 flex-1 wrap-anywhere">{{ statusText(item) }}</span>
          <button
            v-if="item.status === 'failed' && canRetry(item)"
            type="button"
            class="shrink-0 font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            @click="retry(item)"
          >
            Ulangi
          </button>
        </p>

        <!-- Belum yakin: pengguna memilih programnya, juga jenisnya bila AI tidak bisa membaca dokumen -->
        <div v-if="item.status === 'review'" class="mt-2 space-y-2">
          <ProgramPicker
            v-model="item.choice"
            :candidates="item.candidates"
            :programs="allPrograms"
            :disabled="item.saving"
          />
          <div class="flex flex-wrap items-center gap-2">
            <div
              v-if="!item.documentType"
              class="inline-flex rounded-md border border-neutral-200 dark:border-slate-700 p-0.5"
              role="group"
              aria-label="Jenis dokumen"
            >
              <button
                v-for="option in TYPE_OPTIONS"
                :key="option.value"
                type="button"
                class="h-6 px-2 rounded text-xs font-medium transition-colors cursor-pointer"
                :class="item.typeChoice === option.value
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-neutral-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'"
                :aria-pressed="item.typeChoice === option.value"
                :disabled="item.saving"
                @click="item.typeChoice = option.value"
              >
                {{ option.label }}
              </button>
            </div>
            <div class="ml-auto flex items-center gap-1">
              <!-- AI tidak membaca apa pun (mis. batas permintaan): baca ulang lebih dulu -->
              <button
                v-if="canRetry(item)"
                type="button"
                class="kumo-action kumo-ghost px-1.5 text-xs"
                :disabled="item.saving"
                @click="retry(item)"
              >
                Ulangi
              </button>
              <button
                type="button"
                class="kumo-action kumo-ghost px-1.5 text-xs"
                :disabled="item.saving"
                @click="skip(item)"
              >
                Lewati
              </button>
              <button
                type="button"
                class="btn-save min-h-8 px-2.5 py-1"
                :disabled="!canSave(item)"
                @click="saveChoice(item)"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { PhX } from '@phosphor-icons/vue';
import { ref, computed, watch } from 'vue';

import { useTaxStore, formatRupiah } from '../../store/taxStore';
import { useDocumentUploadQueue } from '../../store/documentUploadQueue';
import ProgramPicker from './ProgramPicker.vue';
import UploadProgress from '../ui/UploadProgress.vue';

const uploadStates = {
  pending: { label: 'Menunggu', color: 'status-amber' },
  processing: { label: 'Diproses', color: 'status-blue' },
  matched: { label: 'Tersimpan', color: 'status-green' },
  duplicate: { label: 'Sudah ada', color: 'status-neutral' },
  review: { label: 'Perlu dipilih', color: 'status-amber' },
  failed: { label: 'Gagal', color: 'status-red' },
  skipped: { label: 'Dilewati', color: 'status-neutral' },
};

const TYPE_OPTIONS = [
  { value: 'invoice', label: 'Invoice' },
  { value: 'faktur_pajak', label: 'Faktur Pajak' }
];

const store = useTaxStore();
const { queue, counts, canSave, saveChoice, skip, canRetry, retry, clearFinished } = useDocumentUploadQueue();

const expanded = ref(false);
const allPrograms = computed(() => store.programs.value || []);
const isAllFinished = computed(() => counts.value.total > 0 && counts.value.finished === counts.value.total);

const headline = computed(() => {
  const c = counts.value;
  if (queue.isProcessing) {
    return `${c.finished + (c.review || 0)} dari ${c.total} berkas diproses`;
  }
  const parts = [
    c.matched && `${c.matched} masuk ke program`,
    c.duplicate && `${c.duplicate} sudah ada`,
    c.review && `${c.review} perlu dipilih`,
    c.failed && `${c.failed} gagal`,
    c.skipped && `${c.skipped} dilewati`
  ].filter(Boolean);
  return parts.join(' · ') || 'Selesai';
});

// Buka daftar otomatis bila ada berkas yang perlu dipilih atau gagal, supaya tidak terlewat
watch(
  () => (counts.value.review || 0) + (counts.value.failed || 0),
  (needsAttention, before) => {
    if (needsAttention > (before || 0)) expanded.value = true;
  }
);

function close() {
  clearFinished();
  expanded.value = false;
}

function isFaktur(item) {
  return item.documentType === 'faktur_pajak';
}

function statusText(item) {
  switch (item.status) {
    case 'pending':
      return 'Menunggu diproses';
    case 'processing':
      return 'AI sedang membaca dokumen…';
    case 'matched': {
      const number = isFaktur(item)
        ? item.extracted?.faktur_number && `No. Faktur ${item.extracted.faktur_number}`
        : item.extracted?.invoice_no && `No. Invoice ${item.extracted.invoice_no}`;
      return [
        `${isFaktur(item) ? 'Faktur Pajak' : 'Invoice'} masuk ke ${item.program?.title}`,
        item.program?.company_name,
        item.reason,
        // Tidak diulang bila alasannya sudah nomor yang sama
        number !== item.reason && number
      ].filter(Boolean).join(' · ');
    }
    case 'duplicate':
      return item.message;
    case 'review': {
      const extracted = item.extracted || {};
      // Penjual → pembeli ikut ditampilkan: No. SJ yang sama bisa milik badan usaha lain
      const parties = [extracted.supplier_name, extracted.bill_to].filter(Boolean).join(' → ');
      const read = [
        isFaktur(item) ? 'Faktur Pajak' : (extracted.document_type ? 'Invoice' : null),
        extracted.sj_number
          ? `SJ ${extracted.sj_number}`
          : isFaktur(item) && extracted.dpp_amount && `DPP ${formatRupiah(extracted.dpp_amount)}`,
        extracted.program_name,
        parties
      ].filter(Boolean).join(' · ');
      return read ? `${item.message} Terbaca: ${read}` : item.message;
    }
    case 'skipped':
      return 'Dilewati, tidak disimpan';
    default:
      return item.message || 'Gagal diproses.';
  }
}
</script>
