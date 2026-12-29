<template>
  <div v-if="program" class="space-y-6 select-none w-full pb-10">
    <!-- Judul, ringkasan, dan status -->
    <div>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h1 class="page-title min-w-0 text-neutral-900 dark:text-slate-100">{{ program.program_name }}</h1>
        <button v-if="canEditProgram" type="button" @click="isEditModalOpen = true"
          class="kumo-action kumo-action-lg">
          <PhNotePencil aria-hidden="true" class="size-4" /> Edit program
        </button>
      </div>
      <p v-if="canViewMasterColumns" class="text-xs text-neutral-600 dark:text-slate-400 mt-1">
        {{ program.supplier }} · {{ program.category }} · {{ program.brand || getProgramBrand(program) }}
      </p>
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1 mt-3 text-xs text-neutral-600 dark:text-slate-400">
        <DocumentStatusBadge :program="program" detailed />
        <span class="text-slate-300 dark:text-slate-600">·</span>
        <span>Diarsipkan oleh {{ uploaderName }} · diperbarui {{ formatDate(program.program_date) }}</span>
      </div>
    </div>

    <!-- Dokumen: tiga kartu berjejer -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <section
        v-for="cat in documentCategories"
        :key="cat.type"
        class="flex min-w-0 flex-col rounded-xl border border-neutral-200 bg-neutral-50/80 p-1 shadow-xs dark:border-slate-700 dark:bg-slate-800/60"
      >
        <div class="flex min-h-12 flex-wrap items-center justify-between gap-2 px-3 py-2">
          <h3 class="inline-flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-slate-100">
            <component :is="cat.icon" class="size-4 text-neutral-600 dark:text-slate-300" aria-hidden="true" /> {{ cat.label }}
            <span
              v-if="cat.type === 'faktur_pajak' && !requiresTaxInvoice(program)"
              class="rounded-md bg-neutral-200/80 px-1.5 py-0.5 text-[11px] font-medium text-neutral-600 dark:bg-slate-700 dark:text-slate-300"
            >
              Tanpa FP
            </span>
            <span v-if="getDocs(cat.type).length > 0" class="rounded-md border border-neutral-200 bg-white px-1.5 text-xs font-normal text-neutral-600 tabular-nums dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {{ getDocs(cat.type).length }}
            </span>
          </h3>
          <button
            v-if="getDocs(cat.type).length > 0 && canUploadDoc(cat.type)"
            type="button"
            class="kumo-action"
            :aria-label="'Tambah ' + cat.label"
            title="Unggah berkas tambahan"
            @click="openUpload(cat.type, cat.label)"
          >
            <PhPlus class="size-4" aria-hidden="true" /> Tambah
          </button>
        </div>

        <!-- Daftar berkas -->
        <ul v-if="getDocs(cat.type).length > 0" class="max-h-[208px] flex-1 divide-y divide-neutral-200 overflow-y-auto rounded-lg bg-white ring-1 ring-black/5 dark:divide-slate-700 dark:bg-slate-900 dark:ring-white/10">
          <li
            v-for="(doc, dIdx) in getDocs(cat.type)"
            :key="doc.id || doc.file_name || dIdx"
            class="flex flex-col gap-2 p-3"
          >
            <div class="flex min-w-0 items-start gap-2.5">
              <component :is="fileIcon(doc)" aria-hidden="true" class="mt-0.5 size-5 shrink-0 text-neutral-500 dark:text-slate-400" />
              <div class="min-w-0">
                <p class="wrap-anywhere text-sm font-medium text-neutral-900 dark:text-slate-100">{{ doc.file_name }}</p>
                <p class="mt-0.5 text-xs text-neutral-600 dark:text-slate-400">
                  {{ formatUploadDate(doc.uploaded_at || program.program_date) }}
                </p>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-1">
              <button
                type="button"
                class="kumo-action"
                title="Pratinjau berkas"
                @click="openPreviewDoc(doc)"
              >
                <PhEye aria-hidden="true" class="size-4" /> Lihat
              </button>
              <button
                type="button"
                class="kumo-action kumo-ghost px-2"
                title="Unduh berkas"
                @click="downloadDocItem(doc)"
              >
                <PhDownloadSimple aria-hidden="true" class="size-4" /> Unduh
              </button>
              <button
                v-if="canDeleteDoc(cat.type)"
                type="button"
                class="kumo-action kumo-ghost kumo-delete ml-auto px-2"
                title="Hapus berkas ini"
                @click="deleteDocItem(doc, cat.label)"
              >
                <PhTrash aria-hidden="true" class="size-4" /> Hapus
              </button>
            </div>
          </li>
        </ul>

        <!-- Belum ada berkas: area unggah, atau keterangan bila tidak berhak mengunggah -->
        <button
          v-else-if="canUploadDoc(cat.type)"
          type="button"
          class="flex-1 min-h-[108px] bg-white dark:bg-slate-900 rounded-lg border border-dashed border-neutral-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex flex-col items-center justify-center gap-1 cursor-pointer"
          @click="openUpload(cat.type, cat.label)"
        >
          <PhCloudArrowUp class="size-5 text-neutral-600 dark:text-slate-300" aria-hidden="true" />
          <span class="text-ui font-medium text-slate-700 dark:text-slate-300">Unggah {{ cat.label }}</span>
          <span class="text-xs text-slate-400 dark:text-slate-500">
            {{ cat.type === 'faktur_pajak' && !requiresTaxInvoice(program) ? 'Opsional · tidak wajib untuk kategori ini' : 'PDF, JPG, PNG · maks. 15 MB' }}
          </span>
        </button>
        <div
          v-else
          class="flex-1 min-h-[96px] rounded-lg border border-dashed border-neutral-200 dark:border-slate-800 flex flex-col items-center justify-center gap-1 px-3 text-center"
        >
          <span class="text-xs font-medium text-neutral-600 dark:text-slate-400">
            {{ cat.type === 'faktur_pajak' && !requiresTaxInvoice(program) ? 'Tanpa Faktur Pajak' : 'Belum ada berkas' }}
          </span>
          <span class="text-xs text-slate-400 dark:text-slate-500">
            {{ cat.type === 'faktur_pajak' && !requiresTaxInvoice(program)
              ? 'Kategori ini tidak memerlukan Faktur Pajak'
              : (cat.type === 'mou' ? 'Diunggah oleh Tim Gudang / SCM' : 'Diunggah oleh Tim Finance / SCM') }}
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
      <section v-if="canViewFinanceColumns" class="bg-white dark:bg-[#111827] rounded-xl border border-neutral-200 dark:border-slate-800 flex flex-col">
        <h3 class="px-5 pt-4 text-sm font-semibold text-neutral-900 dark:text-slate-100">Nilai & Perpajakan</h3>

        <dl class="px-5 pt-4 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
          <div v-for="field in invoiceFields" :key="field.label" class="min-w-0">
            <dt class="text-xs text-neutral-600 dark:text-slate-400">{{ field.label }}</dt>
            <dd class="mt-0.5 text-ui font-medium text-slate-800 dark:text-slate-200 truncate" :title="field.value">{{ field.value || '-' }}</dd>
          </div>
        </dl>

        <dl class="mx-5 mt-5 border-t border-slate-100 dark:border-slate-800 divide-y divide-neutral-200 dark:divide-slate-800">
          <div v-for="row in amountRows" :key="row.label" class="py-2 flex items-center justify-between text-xs">
            <dt class="text-neutral-600 dark:text-slate-400">{{ row.label }}</dt>
            <dd class="font-medium text-slate-800 dark:text-slate-200 tabular-nums">{{ formatRupiah(row.value) }}</dd>
          </div>
        </dl>

        <div class="mt-auto px-5 py-4 border-t border-neutral-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2 min-w-0">
            <span class="text-xs font-medium text-slate-700 dark:text-slate-300" title="DPP + PPN (termasuk pajak)">Total Payment</span>
            <PaymentStatusBadge
              :status="program.payment_status"
              :options="editPaymentStatusOptions"
              :editable="canEditFinance || isAdmin"
              @change="handlePaymentStatusChange"
            />
          </div>
          <span class="text-base font-semibold text-neutral-900 dark:text-slate-100 tabular-nums">
            {{ formatRupiah(program.total_invoice) }}
          </span>
        </div>
      </section>

      <section v-if="canViewMasterColumns" class="bg-white dark:bg-[#111827] rounded-xl border border-neutral-200 dark:border-slate-800">
        <h3 class="px-5 pt-4 text-sm font-semibold text-neutral-900 dark:text-slate-100">Data Program & Supplier</h3>

        <dl class="px-5 py-4 grid grid-cols-2 gap-x-6 gap-y-4">
          <div v-for="field in programFields" :key="field.label" class="min-w-0">
            <dt class="text-xs text-neutral-600 dark:text-slate-400">{{ field.label }}</dt>
            <dd class="mt-0.5 text-ui font-medium text-slate-800 dark:text-slate-200 truncate" :title="field.value">{{ field.value || '-' }}</dd>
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
      :program-id="program.id"
    />

    <!-- Document Preview Sheet -->
    <DocumentPreviewSheet
      v-model:open="isPreviewSheetOpen"
      :document="selectedPreviewDoc"
      :program="program"
    />

    <!-- Modal Konfirmasi Hapus Berkas Dokumen -->
    <ConfirmDialog v-if="docToDelete" title="Hapus berkas dokumen?" :busy="isDeletingDoc"
      @cancel="docToDelete = null" @confirm="confirmDeleteDoc">
      Berkas <strong>{{ docToDelete.label }}</strong> akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.
      <template #details>
        <dt>Tipe dokumen</dt><dd>{{ docToDelete.label }}</dd>
        <template v-if="docToDelete.fileName">
          <dt>Nama berkas</dt><dd>{{ docToDelete.fileName }}</dd>
        </template>
      </template>
    </ConfirmDialog>

    <!-- Modal Konfirmasi Hapus Program -->
    <ConfirmDialog v-if="isDeleteProgramModalOpen" title="Hapus program ini?" confirm-label="Ya, Hapus Program"
      @cancel="isDeleteProgramModalOpen = false" @confirm="executeDeleteProgram">
      Program <strong>{{ program?.program_name }}</strong> dan seluruh berkas perpajakan terkait akan dihapus.
    </ConfirmDialog>
  </div>

  <!-- Not Found State -->
  <div v-else class="bg-white dark:bg-[#111827] rounded-xl border border-neutral-200 dark:border-slate-800 p-12 text-center space-y-3">
    <PhWarning weight="fill" class="mx-auto size-6 text-amber-600" aria-hidden="true" />
    <h3 class="text-base font-semibold text-slate-800 dark:text-slate-200">Program Tidak Ditemukan</h3>
    <p class="text-xs text-neutral-600 dark:text-slate-400">Program mungkin telah dihapus atau URL tidak sesuai.</p>
    <router-link
      to="/programs"
      class="inline-flex items-center gap-2 px-4 py-2 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-neutral-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 font-medium"
    >
      <span>Kembali ke Arsip Program</span>
    </router-link>
  </div>
</template>

<script setup>
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';
import {
  PhCloudArrowUp, PhDownloadSimple, PhEye, PhFileImage, PhFilePdf, PhFileText,
  PhNotePencil, PhPackage, PhPlus, PhReceipt, PhTrash, PhWarning,
} from '@phosphor-icons/vue';
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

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
  requiresTaxInvoice,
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

function fileIcon(doc) {
  if (doc.mime_type?.includes('pdf') || /\.pdf$/i.test(doc.file_name)) return PhFilePdf;
  if (doc.mime_type?.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(doc.file_name)) return PhFileImage;
  return PhFileText;
}

const documentCategories = [
  { type: 'invoice', label: 'Invoice', icon: PhReceipt },
  { type: 'faktur_pajak', label: 'Faktur Pajak', icon: PhFileText },
  { type: 'mou', label: 'Memo/DO', icon: PhPackage }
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
