<template>
  <Teleport to="body">
    <dialog
      v-if="open"
      ref="dialog"
      aria-labelledby="document-preview-title"
      class="fixed inset-0 m-auto h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-slate-900 dark:text-slate-100 backdrop:bg-slate-900/55 backdrop:backdrop-blur-xs sm:p-5"
      @click.self="close"
      @cancel.prevent="close"
    >
      <div class="mx-auto flex h-full max-w-[1120px] flex-col overflow-hidden bg-white shadow-2xl sm:rounded-xl dark:bg-gray-900">
        <header class="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1 border-b border-slate-200 px-3 py-2.5 sm:px-5 sm:py-3 dark:border-slate-700">
          <div class="flex min-w-0 items-baseline gap-3">
            <h2 id="document-preview-title" class="shrink-0 text-base font-semibold sm:text-lg">{{ documentTitle }}</h2>
            <span v-if="program?.program_name" class="hidden truncate border-l border-slate-300 pl-3 text-sm font-medium sm:block dark:border-slate-600" :title="program.program_name">
              {{ program.program_name }}
            </span>
          </div>
          <div class="flex items-center gap-1 text-xs font-medium sm:row-span-2 sm:gap-2">
            <template v-if="actualFileUrl">
              <a
                :href="actualFileUrl" target="_blank" rel="noopener noreferrer"
                class="rounded-md px-2 py-2 text-slate-700 hover:bg-slate-100 sm:border sm:border-slate-200 sm:px-3 dark:text-slate-200 dark:hover:bg-slate-800 dark:sm:border-slate-700"
              >Tab baru</a>
              <a
                :href="actualFileUrl" :download="document?.file_name || documentTitle"
                class="rounded-md border border-blue-600 bg-blue-600 px-2 py-2 text-white hover:bg-blue-700 sm:px-4"
              >Unduh</a>
            </template>
            <button type="button" autofocus class="cursor-pointer rounded-md px-2 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" @click="close">
              Tutup
            </button>
          </div>
          <div class="col-span-2 flex min-w-0 items-center gap-2 text-xs text-slate-500 sm:col-span-1 dark:text-slate-400">
            <span class="truncate" :title="document?.file_name">{{ document?.file_name }}</span>
            <span v-if="document?.uploaded_at" class="hidden shrink-0 md:inline">· &nbsp;Diunggah {{ formatUploadDate(document.uploaded_at) }}</span>
          </div>
        </header>

        <DocumentViewer
          v-if="actualFileUrl && (isPdf || isImage)"
          :key="actualFileUrl"
          :src="actualFileUrl"
          :alt="document?.file_name || documentTitle"
          :pdf="isPdf"
        />
        <div v-else class="grid grow place-items-center bg-slate-100 p-6 text-center text-sm dark:bg-slate-950" role="status">
          <p v-if="isLoading">Memuat dokumen…</p>
          <p v-else-if="actualFileUrl">Pratinjau tidak tersedia untuk format ini. Unduh berkas untuk membukanya.</p>
          <p v-else-if="loadFailed">Berkas gagal dimuat. Coba buka kembali dokumen.</p>
          <p v-else>Belum ada berkas yang diunggah untuk {{ documentTitle }}.</p>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { formatUploadDate, useTaxStore } from '../../store/taxStore';
import DocumentViewer from './DocumentViewer.vue';

const props = defineProps({
  open: Boolean,
  document: Object,
  program: Object,
});
const emit = defineEmits(['update:open']);
const store = useTaxStore();
const dialog = ref(null);
const actualFileUrl = ref(null);
const isLoading = ref(false);
const loadFailed = ref(false);

function close() {
  emit('update:open', false);
}

watch(dialog, (element, previous, onCleanup) => {
  if (!element) return;
  const overflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  element.showModal();
  onCleanup(() => {
    element.close();
    document.body.style.overflow = overflow;
  });
}, { flush: 'post' });

watch([() => props.open, () => props.document], async ([open, doc], previous, onCleanup) => {
  actualFileUrl.value = null;
  isLoading.value = false;
  loadFailed.value = false;
  if (!open || !doc) return;

  let active = true;
  onCleanup(() => { active = false; });
  isLoading.value = true;
  try {
    const url = doc.file_data || doc.file_url || (doc.id && await store.loadDocumentContent(doc.id));
    if (active) actualFileUrl.value = url || null;
  } catch {
    if (active) loadFailed.value = true;
  } finally {
    if (active) isLoading.value = false;
  }
}, { immediate: true });

const isPdf = computed(() =>
  props.document?.mime_type?.includes('pdf') || /\.pdf$/i.test(props.document?.file_name) ||
  actualFileUrl.value?.startsWith('data:application/pdf')
);
const isImage = computed(() =>
  props.document?.mime_type?.includes('image') || /\.(png|jpe?g|webp|gif|svg)$/i.test(props.document?.file_name) ||
  actualFileUrl.value?.startsWith('data:image/')
);
const documentTitle = computed(() => store.getDocTypeLabel(props.document?.document_type) || 'Pratinjau Dokumen');
</script>
