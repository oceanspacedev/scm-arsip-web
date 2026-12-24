<template>
  <div v-if="program" class="space-y-6 select-none max-w-7xl mx-auto pb-10">
    <!-- Judul, ringkasan, dan status -->
    <div>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h1 class="page-title min-w-0 text-slate-900 dark:text-slate-100">{{ program.program_name }}</h1>
        <button v-if="canEditProgram" type="button" @click="isEditModalOpen = true"
          class="data-control inline-flex cursor-pointer items-center gap-2 hover:bg-neutral-50 dark:hover:bg-slate-700">
          <SquarePen aria-hidden="true" class="size-4 stroke-[1.6]" /> Edit program
        </button>
      </div>
      <p v-if="canViewMasterColumns" class="text-sm text-slate-500 dark:text-slate-400 mt-1">
        {{ program.supplier }} · {{ program.category }} · {{ program.brand || getProgramBrand(program) }}
      </p>
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1 mt-3 text-xs text-slate-500 dark:text-slate-400">
        <DocumentStatusBadge :program="program" detailed />
        <span class="text-slate-300 dark:text-slate-600">·</span>
        <span>Diarsipkan oleh {{ uploaderName }} · diperbarui {{ formatDate(program.program_date) }}</span>
      </div>
    </div>

    <!-- Dokumen: tiga kartu berjejer -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <section
        v-for="cat in documentCategories"
        :key="cat.type"
        class="bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col"
      >
        <div class="flex flex-wrap items-center justify-between gap-3 mb-3 min-h-[28px]">
          <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {{ cat.label }}
            <span v-if="getDocs(cat.type).length > 0" class="ml-1 text-xs font-normal text-slate-400 dark:text-slate-500 tabular-nums">
              {{ getDocs(cat.type).length }}
            </span>
          </h3>
          <button
            v-if="getDocs(cat.type).length > 0 && canUploadDoc(cat.type)"
            type="button"
            class="btn-add"
            title="Unggah berkas tambahan"
            @click="openUpload(cat.type, cat.label)"
          >
            Tambah
          </button>
        </div>

        <!-- Daftar berkas -->
        <ul v-if="getDocs(cat.type).length > 0" class="-mx-2 max-h-[208px] overflow-y-auto">
          <li
            v-for="(doc, dIdx) in getDocs(cat.type)"
            :key="doc.id || doc.file_name || dIdx"
            class="flex flex-col items-start gap-1 px-2 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <div class="min-w-0 w-full">
              <p class="text-[13px] font-medium text-slate-800 dark:text-slate-200 break-words" :title="doc.file_name">
                {{ doc.file_name }}
              </p>
              <p class="text-xs text-slate-400 dark:text-slate-500 mt-0.5 truncate">
                {{ formatUploadDate(doc.uploaded_at || program.program_date) }}
              </p>
            </div>
            <div class="flex items-center shrink-0">
              <button
                type="button"
                class="p-1.5 text-xs rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
                title="Pratinjau berkas"
                @click="openPreviewDoc(doc)"
              >
                Lihat
              </button>
              <button
                type="button"
                class="p-1.5 text-xs rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
                title="Unduh berkas"
                @click="downloadDocItem(doc)"
              >
                Unduh
              </button>
              <button
                v-if="canDeleteDoc(cat.type)"
                type="button"
                class="p-1.5 text-xs rounded-md text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                title="Hapus berkas ini"
                @click="deleteDocItem(doc, cat.label)"
              >
                Hapus
              </button>
            </div>
          </li>
        </ul>

        <!-- Belum ada berkas: area unggah, atau keterangan bila tidak berhak mengunggah -->
        <button
          v-else-if="canUploadDoc(cat.type)"
          type="button"
          class="flex-1 min-h-[96px] rounded-lg border border-dashed border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex flex-col items-center justify-center gap-1 cursor-pointer"
          @click="openUpload(cat.type, cat.label)"
        >
          <span class="text-xs font-medium text-slate-700 dark:text-slate-300">Unggah {{ cat.label }}</span>
          <span class="text-xs text-slate-400 dark:text-slate-500">PDF, JPG, PNG · maks. 15 MB</span>
        </button>
        <div
          v-else
          class="flex-1 min-h-[96px] rounded-lg border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center gap-1 px-3 text-center"
        >
          <span class="text-xs font-medium text-slate-500 dark:text-slate-400">Belum ada berkas</span>
          <span class="text-xs text-slate-400 dark:text-slate-500">
            {{ cat.type === 'mou' ? 'Diunggah oleh Tim Gudang / SCM' : 'Diunggah oleh Tim Finance / SCM' }}
          </span>
        </div>
      </section>
    </div>

    <!-- Rincian: nilai & perpajakan, serta data program -->
    <div
      v-if="canViewFinanceColumns || canViewMasterColumns"
      class="grid grid-cols-1 gap-4"
      :class="(canViewFinanceColumns && canViewMasterColumns) ? 'lg:grid-cols-2' : 'lg:grid-cols-1'"
    >
      <section v-if="canViewFinanceColumns" class="bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col">
        <h3 class="px-5 pt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Nilai & Perpajakan</h3>

        <dl class="px-5 pt-4 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
          <div v-for="field in invoiceFields" :key="field.label" class="min-w-0">
            <dt class="text-xs text-slate-500 dark:text-slate-400">{{ field.label }}</dt>
            <dd class="mt-0.5 text-[13px] font-medium text-slate-800 dark:text-slate-200 truncate" :title="field.value">{{ field.value || '-' }}</dd>
          </div>
        </dl>

        <dl class="mx-5 mt-5 border-t border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          <div v-for="row in amountRows" :key="row.label" class="py-2 flex items-center justify-between text-xs">
            <dt class="text-slate-500 dark:text-slate-400">{{ row.label }}</dt>
            <dd class="font-medium text-slate-800 dark:text-slate-200 tabular-nums">{{ formatRupiah(row.value) }}</dd>
          </div>
        </dl>

        <div class="mt-auto px-5 py-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2 min-w-0">
            <span class="text-xs font-medium text-slate-700 dark:text-slate-300" title="DPP + PPN (termasuk pajak)">Total Payment</span>
            <PaymentStatusBadge
              :status="program.payment_status"
              :options="editPaymentStatusOptions"
              :editable="canEditFinance || isAdmin"
              @change="handlePaymentStatusChange"
            />
          </div>
          <span class="text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {{ formatRupiah(program.total_invoice) }}
          </span>
        </div>
      </section>

      <section v-if="canViewMasterColumns" class="bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800">
        <h3 class="px-5 pt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Data Program & Supplier</h3>

        <dl class="px-5 py-4 grid grid-cols-2 gap-x-6 gap-y-4">
          <div v-for="field in programFields" :key="field.label" class="min-w-0">
            <dt class="text-xs text-slate-500 dark:text-slate-400">{{ field.label }}</dt>
            <dd class="mt-0.5 text-[13px] font-medium text-slate-800 dark:text-slate-200 truncate" :title="field.value">{{ field.value || '-' }}</dd>
          </div>
        </dl>
      </section>
    </div>

    <ProgramFormDialog v-model:open="isEditModalOpen" :program="program" />

    <!-- Upload Document Modal -->
    <DocumentUploadModal
      v-model:open="isUploadModalOpen"
      :docType="uploadTargetType"
      :docLabel="uploadTargetLabel"
      @uploaded="handleDocumentUploaded"
    />

    <!-- Document Preview Sheet -->
    <DocumentPreviewSheet
      v-model:open="isPreviewSheetOpen"
      :document="selectedPreviewDoc"
      :program="program"
    />

    <!-- Modal Konfirmasi Hapus Berkas Dokumen -->
    <Teleport to="body">
      <div
        v-if="docToDelete"
        class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-xs"
      >
        <div class="bg-white dark:bg-[#111827] rounded-xl max-w-sm w-full p-5 shadow-xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">

          <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100 text-center mb-1">
            Hapus Berkas Dokumen?
          </h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 text-center leading-relaxed mb-4">
            Apakah Anda yakin ingin menghapus berkas <strong class="text-slate-800 dark:text-slate-200">{{ docToDelete.label }}</strong>? Tindakan ini tidak dapat dibatalkan.
          </p>

          <div class="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-lg border border-slate-200 dark:border-slate-800 mb-4 text-xs">
            <div class="flex items-center justify-between">
              <span class="text-slate-500 dark:text-slate-400">Tipe Dokumen:</span>
              <span class="font-medium text-slate-800 dark:text-slate-200">{{ docToDelete.label }}</span>
            </div>
            <div v-if="docToDelete.fileName" class="flex items-center justify-between mt-1 pt-1 border-t border-slate-200 dark:border-slate-800">
              <span class="text-slate-500 dark:text-slate-400">Nama File:</span>
              <span class="font-mono text-slate-700 dark:text-slate-300 truncate max-w-[160px]">{{ docToDelete.fileName }}</span>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              :disabled="isDeletingDoc"
              class="w-full py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              @click="docToDelete = null"
            >
              Batal
            </button>
            <button
              type="button"
              :disabled="isDeletingDoc"
              class="w-full py-2 rounded-lg font-medium text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              @click="confirmDeleteDoc"
            >
              <span>{{ isDeletingDoc ? 'Menghapus...' : 'Ya, Hapus' }}</span>
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Modal Konfirmasi Hapus Program -->
    <Teleport to="body">
      <div
        v-if="isDeleteProgramModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-xs"
      >
        <div class="bg-white dark:bg-[#111827] rounded-xl max-w-sm w-full p-5 shadow-xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">

          <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100 text-center mb-1">
            Hapus Program Ini?
          </h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 text-center leading-relaxed mb-4">
            Apakah Anda yakin ingin menghapus program <strong class="text-slate-800 dark:text-slate-200">{{ program?.program_name }}</strong>? Seluruh berkas perpajakan terkait akan dihapus.
          </p>

          <div class="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              class="w-full py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs transition-colors cursor-pointer"
              @click="isDeleteProgramModalOpen = false"
            >
              Batal
            </button>
            <button
              type="button"
              class="w-full py-2 rounded-lg font-medium text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              @click="executeDeleteProgram"
            >
              <span>Ya, Hapus Program</span>
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>

  <!-- Not Found State -->
  <div v-else class="bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
    <h3 class="text-base font-bold text-slate-800 dark:text-slate-200">Program Tidak Ditemukan</h3>
    <p class="text-xs text-slate-500 dark:text-slate-400">Program mungkin telah dihapus atau URL tidak sesuai.</p>
    <router-link
      to="/programs"
      class="inline-flex items-center gap-2 px-4 py-2 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 font-medium"
    >
      <span>Kembali ke Arsip Program</span>
    </router-link>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { SquarePen } from '@lucide/vue';
import ProgramFormDialog from '../components/programs/ProgramFormDialog.vue';
import PaymentStatusBadge from '../components/programs/PaymentStatusBadge.vue';
import DocumentStatusBadge from '../components/programs/DocumentStatusBadge.vue';
import { paymentStatusOptions } from '../utils/paymentStatus';

import DocumentUploadModal from '../components/detail/DocumentUploadModal.vue';
import DocumentPreviewSheet from '../components/detail/DocumentPreviewSheet.vue';
import {
  useTaxStore,
  formatRupiah,
  formatDate,
  formatUploadDate,
  getProgramMonth,
  getProgramYear,
  getProgramCompanyName,
  getProgramBrand,
  getProgramPoSjNumber,
  getPphLabel,
} from '../store/taxStore';

const route = useRoute();
const router = useRouter();
const store = useTaxStore();

const isAdmin = computed(() => store.isAdmin.value);
const canEditFinance = computed(() => store.canEditFinance.value);
const canEditProgram = computed(() => store.canEditProgram.value);
const canViewMasterColumns = computed(() => store.canViewMasterColumns.value);
const canViewFinanceColumns = computed(() => store.canViewFinanceColumns.value);

function canUploadDoc(docType) {
  return store.canUploadDoc(docType);
}

function canDeleteDoc(docType) {
  return store.canDeleteDoc(docType);
}

const programId = computed(() => route.params.id);
const program = computed(() => store.getProgramById(programId.value));

const uploaderName = computed(() => store.currentUser.value?.name || 'Bagas Nugroho');

const documentCategories = [
  { type: 'invoice', label: 'Invoice' },
  { type: 'faktur_pajak', label: 'Faktur Pajak' },
  { type: 'mou', label: 'Memo/DO' }
];

// Rincian kartu bawah: label di atas nilai supaya ringkas
const invoiceFields = computed(() => {
  const p = program.value;
  if (!p) return [];
  return [
    { label: 'No. Invoice', value: p.invoice_number },
    { label: 'Tanggal Invoice', value: formatDate(p.program_date) },
    { label: 'Jatuh Tempo', value: formatDueDate(p.program_date) },
    { label: 'No. Faktur Pajak', value: p.faktur_number },
    { label: 'Tanggal Faktur Pajak', value: p.faktur_date ? formatDate(p.faktur_date) : '' }
  ];
});

const amountRows = computed(() => {
  const p = program.value;
  if (!p) return [];
  return [
    { label: 'DPP', value: p.dpp },
    { label: 'PPN', value: p.ppn },
    { label: getPphLabel(p.pph_type), value: p.pph || 0 }
  ];
});

const programFields = computed(() => {
  const p = program.value;
  if (!p) return [];
  return [
    { label: 'Company Name', value: p.company_name || getProgramCompanyName(p) },
    { label: 'No. PO / SJ', value: p.po_sj_number || getProgramPoSjNumber(p) },
    { label: 'Nama Supplier', value: p.supplier },
    { label: 'NPWP Supplier', value: p.npwp || '02.010.121.3-071.000' },
    { label: 'Kategori', value: p.category },
    { label: 'Brand', value: p.brand || getProgramBrand(p) },
    { label: 'Bulan / Masa Pajak', value: `${getProgramMonth(p.program_date)} ${getProgramYear(p.program_date)}` },
    { label: 'Nomor Memo/DO', value: p.mou_number || `DO/SCM/2026/${String(p.id).padStart(3, '0')}` },
    { label: 'Periode', value: `${formatDate(p.program_date)} – ${formatDueDate(p.program_date)}` }
  ];
});

function getDocs(docType) {
  return (program.value?.documents || []).filter(d => d.document_type === docType);
}

function getDoc(docType) {
  return (program.value?.documents || []).find(d => d.document_type === docType) || null;
}

function formatDueDate(dateStr) {
  if (!dateStr) return '-';
  try {
    const s = String(dateStr).trim();
    let d;
    const dmy = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
    if (dmy) {
      d = new Date(parseInt(dmy[3], 10), parseInt(dmy[2], 10) - 1, parseInt(dmy[1], 10));
    } else {
      const ymd = s.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})/);
      if (ymd) {
        d = new Date(parseInt(ymd[1], 10), parseInt(ymd[2], 10) - 1, parseInt(ymd[3], 10));
      } else {
        d = new Date(s);
      }
    }
    if (isNaN(d.getTime())) return '-';
    d.setDate(d.getDate() + 30);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  } catch (e) {
    return '-';
  }
}

function goBack() {
  router.push('/programs');
}

// Upload Modal State
const isUploadModalOpen = ref(false);
const uploadTargetType = ref('faktur_pajak');
const uploadTargetLabel = ref('Faktur Pajak');

function openUpload(docType, label) {
  uploadTargetType.value = docType;
  uploadTargetLabel.value = label;
  isUploadModalOpen.value = true;
}

async function handleDocumentUploaded(fileData) {
  if (Array.isArray(fileData)) {
    for (const f of fileData) {
      await store.uploadDocument(program.value.id, f.docType, f);
    }
  } else {
    await store.uploadDocument(program.value.id, fileData.docType, fileData);
  }
}

const isAnalyzingDocId = ref(null);
async function runAiAnalysis(doc) {
  if (!doc?.id || !program.value?.id || isAnalyzingDocId.value) return;
  isAnalyzingDocId.value = doc.id;
  try {
    await store.analyzeDocumentAi(program.value.id, doc.id);
  } finally {
    isAnalyzingDocId.value = null;
  }
}

// Preview Sheet State
const isPreviewSheetOpen = ref(false);
const selectedPreviewDoc = ref(null);

function openPreviewDoc(doc) {
  selectedPreviewDoc.value = doc;
  isPreviewSheetOpen.value = true;
}

function openPreview(docType) {
  const existing = getDoc(docType);
  selectedPreviewDoc.value = existing || {
    document_type: docType,
    file_name: `${docType.toUpperCase()}-${program.value?.invoice_number?.replace(/\//g, '-') || program.value?.id}.pdf`,
    uploaded_at: formatDate(program.value?.program_date),
    uploaded_by: uploaderName.value
  };
  isPreviewSheetOpen.value = true;
}

async function downloadDocItem(doc) {
  if (!doc) return;
  const fileName = doc.file_name || `dokumen-${program.value?.id}.pdf`;

  let downloadUrl = doc.file_data || doc.file_url;
  if (!downloadUrl && doc.id) {
    downloadUrl = await store.loadDocumentContent(doc.id);
  }

  if (downloadUrl) {
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    store.notify(`Dokumen ${fileName} berhasil diunduh.`);
    return;
  }

  const blob = new Blob([
    `SCM TaxVault Document Archive\nProgram: ${program.value?.program_name}\nSupplier: ${program.value?.supplier}\nBerkas: ${fileName}`
  ], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  store.notify(`Dokumen ${fileName} telah diunduh.`);
}

async function downloadDoc(docType) {
  const doc = getDoc(docType);
  if (doc) {
    await downloadDocItem(doc);
  }
}

const docToDelete = ref(null);
const isDeletingDoc = ref(false);
const isDeleteProgramModalOpen = ref(false);

function deleteDocItem(doc, typeLabel) {
  docToDelete.value = {
    id: doc.id,
    type: doc.document_type || doc.type,
    label: typeLabel || store.getDocTypeLabel(doc.document_type || doc.type),
    fileName: doc.file_name || ''
  };
}

function deleteDoc(docType) {
  const label = store.getDocTypeLabel(docType);
  const existing = getDoc(docType);
  docToDelete.value = {
    id: existing?.id,
    type: docType,
    label: label,
    fileName: existing?.file_name || ''
  };
}

async function confirmDeleteDoc() {
  if (!docToDelete.value || isDeletingDoc.value) return;
  isDeletingDoc.value = true;
  try {
    const targetIdentifier = docToDelete.value.id || docToDelete.value.fileName || docToDelete.value.type;
    await store.deleteDocument(program.value.id, targetIdentifier);
  } finally {
    isDeletingDoc.value = false;
    docToDelete.value = null;
  }
}

const isEditModalOpen = ref(false);
const editPaymentStatusOptions = computed(() => paymentStatusOptions(store.masterPaymentStatuses.value));

async function handlePaymentStatusChange(newStatus) {
  if (!program.value?.id) return;
  await store.updatePaymentStatus(program.value.id, newStatus);
}

function confirmDeleteProgram() {
  isDeleteProgramModalOpen.value = true;
}

async function executeDeleteProgram() {
  isDeleteProgramModalOpen.value = false;
  if (await store.deleteProgram(program.value.id)) router.push('/programs');
}
</script>
