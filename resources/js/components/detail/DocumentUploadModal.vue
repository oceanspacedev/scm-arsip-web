<template>
  <Dialog
    :open="open"
    :title="modalTitle"
    description="Pilih satu atau beberapa berkas untuk ditambahkan."
    maxWidth="max-w-md"
    @update:open="$emit('update:open', $event)"
  >
    <template #icon><PhCloudArrowUp class="size-5 shrink-0" aria-hidden="true" /></template>
    <div class="space-y-4 text-xs">
      <!-- Drag & Drop Area -->
      <div
        role="button" tabindex="0" aria-label="Pilih berkas dari komputer"
        class="cursor-pointer rounded-lg border border-dashed px-4 py-7 text-center transition-colors focus-visible:outline-2 focus-visible:outline-blue-500"
        @keydown.enter.prevent="$refs.fileInput.click()"
        @keydown.space.prevent="$refs.fileInput.click()"
        :class="isDragging ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/50' : 'border-neutral-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 bg-neutral-50/50 dark:bg-slate-900/40 hover:bg-slate-100/40 dark:hover:bg-slate-800/40'"
        @dragover.prevent="isDragging = true"
        @dragleave.prevent="isDragging = false"
        @drop.prevent="handleFileDrop"
        @click="$refs.fileInput.click()"
      >
        <input
          ref="fileInput"
          type="file"
          multiple
          accept=".pdf, .jpg, .jpeg, .png"
          class="hidden"
          @change="handleFileChange"
        />

        <div class="flex flex-col items-center justify-center space-y-2">
          <span class="grid size-10 place-items-center rounded-lg border border-neutral-200 bg-white shadow-xs dark:border-slate-600 dark:bg-slate-900">
            <PhFiles class="size-5" aria-hidden="true" />
          </span>
          <div>
            <p class="text-sm font-medium">Tarik berkas ke sini atau <span class="text-blue-600 dark:text-blue-400">pilih berkas</span></p>
            <p class="mt-1 text-xs text-neutral-600 dark:text-slate-400">PDF, JPG, PNG · Maksimal 15 MB per berkas</p>
          </div>
        </div>
      </div>

      <!-- Selected Files List -->
      <div v-if="selectedFiles.length > 0" class="space-y-2">
        <div class="flex items-center justify-between text-xs text-neutral-600 dark:text-slate-400 font-medium px-1">
          <span>{{ selectedFiles.length }} berkas dipilih</span>
          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-1 text-rose-600 hover:underline dark:text-rose-400"
            :disabled="isUploading"
            @click="selectedFiles = []"
          >
            <PhTrash class="size-3.5" aria-hidden="true" /> Hapus semua
          </button>
        </div>

        <div class="max-h-40 overflow-y-auto space-y-1.5 pr-1">
          <div
            v-for="(f, idx) in selectedFiles"
            :key="idx"
            class="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-neutral-200 dark:border-slate-700 flex items-center justify-between gap-2 shadow-2xs"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <component :is="f.type?.startsWith('image/') ? PhFileImage : PhFilePdf" aria-hidden="true" class="size-5 shrink-0 text-neutral-500 dark:text-slate-400" />
              <div class="min-w-0">
                <p class="text-ui font-medium wrap-anywhere">{{ f.name }}</p>
                <p class="text-xs text-neutral-600 dark:text-slate-400">{{ formatSize(f.size) }}</p>
              </div>
            </div>
            <button
              v-if="!isUploading"
              type="button"
              class="kumo-action kumo-ghost kumo-delete size-8 px-0"
              :aria-label="'Batalkan ' + f.name"
              title="Batalkan berkas ini"
              @click="removeFile(idx)"
            >
              <PhX class="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <!-- Progress Bar when Uploading -->
        <div v-if="isUploading" class="p-3 bg-neutral-50 dark:bg-slate-900 rounded-lg border border-neutral-200 dark:border-slate-700 space-y-1.5">
          <div class="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>Mengunggah berkas...</span>
            <span class="font-semibold">{{ uploadProgress }}%</span>
          </div>
          <div role="progressbar" aria-label="Progres unggahan" :aria-valuenow="uploadProgress" class="w-full rounded-full bg-slate-200 dark:bg-slate-800 h-1.5 overflow-hidden">
            <div
              class="bg-blue-600 dark:bg-blue-400 h-1.5 rounded-full transition-all duration-300"
              :style="{ width: uploadProgress + '%' }"
            ></div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-2">
        <button type="button" class="kumo-action min-h-9"
          :disabled="isUploading"
          @click="$emit('update:open', false)"
        >
          Batal
        </button>
        <button
          type="button"
          class="btn-save min-h-9 py-1.5 text-ui"
          :disabled="selectedFiles.length === 0 || isUploading"
          @click="startUpload"
        >
          <PhCircleNotch v-if="isUploading" class="size-4 animate-spin" aria-hidden="true" />
          <PhUploadSimple v-else class="size-4" aria-hidden="true" />
          <span v-if="isUploading">Mengunggah…</span>
          <span v-else>Unggah {{ selectedFiles.length > 0 ? `(${selectedFiles.length}) Berkas` : 'Berkas' }}</span>
        </button>
      </div>
    </template>
  </Dialog>
</template>

<script setup>
import { PhCircleNotch, PhCloudArrowUp, PhFileImage, PhFilePdf, PhFiles, PhTrash, PhUploadSimple, PhX } from '@phosphor-icons/vue';
import { ref, computed, watch } from 'vue';

import Dialog from '../ui/Dialog.vue';

import { useTaxStore } from '../../store/taxStore';

const store = useTaxStore();

const props = defineProps({
  open: {
    type: Boolean,
    default: false
  },
  docType: {
    type: String,
    default: 'faktur_pajak'
  },
  docLabel: {
    type: String,
    default: 'Faktur Pajak'
  }
});

const emit = defineEmits(['update:open', 'uploaded']);

const isDragging = ref(false);
const selectedFiles = ref([]);
const uploadProgress = ref(0);
const isUploading = ref(false);

const modalTitle = computed(() => {
  return `Unggah ${props.docLabel}`;
});

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    selectedFiles.value = [];
    uploadProgress.value = 0;
    isUploading.value = false;
  }
});

function handleFileChange(e) {
  const files = Array.from(e.target.files || []);
  if (files.length > 0) {
    processFiles(files);
  }
  // reset input so the same files can be reselected if needed
  e.target.value = '';
}

function handleFileDrop(e) {
  isDragging.value = false;
  const files = Array.from(e.dataTransfer.files || []);
  if (files.length > 0) {
    processFiles(files);
  }
}

function formatSize(bytes) {
  if (!bytes) return '0 B';
  if (bytes >= 1048576) {
    return `${(bytes / 1048576).toFixed(1)} MB`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function processFiles(files) {
  const maxBytes = 15 * 1024 * 1024; // 15 MB
  const validFiles = [];

  for (const file of files) {
    if (file.size > maxBytes) {
      store.notify(`Berkas "${file.name}" melebihi batas 15 MB.`, 'warning');
      continue;
    }
    // Check if duplicate in current list
    if (!selectedFiles.value.some(f => f.name === file.name && f.size === file.size)) {
      validFiles.push(file);
    }
  }

  selectedFiles.value.push(...validFiles);
}

function removeFile(index) {
  selectedFiles.value.splice(index, 1);
}

async function readFileAsDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

async function startUpload() {
  if (selectedFiles.value.length === 0) return;

  isUploading.value = true;
  uploadProgress.value = 20;

  const total = selectedFiles.value.length;
  const uploadedResults = [];

  for (let i = 0; i < total; i++) {
    const file = selectedFiles.value[i];
    const dataUrl = await readFileAsDataUrl(file);
    const sizeFormatted = formatSize(file.size);

    uploadedResults.push({
      docType: props.docType,
      file: file,
      name: file.name,
      sizeFormatted: sizeFormatted,
      type: file.type || 'application/pdf',
      dataUrl: dataUrl
    });

    uploadProgress.value = Math.min(95, Math.round(((i + 1) / total) * 90));
  }

  uploadProgress.value = 100;

  setTimeout(() => {
    emit('uploaded', uploadedResults);
    isUploading.value = false;
    emit('update:open', false);
  }, 200);
}
</script>
