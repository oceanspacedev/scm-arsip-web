<template>
  <Teleport to="body">
    <dialog
      v-if="open"
      ref="dialog"
      aria-labelledby="document-preview-title"
      class="fixed inset-0 m-auto h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-neutral-900 dark:text-slate-100 backdrop:bg-slate-900/55 backdrop:backdrop-blur-xs sm:p-5"
      @click.self="close"
      @cancel.prevent="close"
    >
      <div class="kumo-dialog mx-auto flex h-full max-w-[1120px] flex-col overflow-hidden rounded-none sm:rounded-xl">
        <header class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 border-b border-neutral-200 px-3 py-2.5 sm:px-5 sm:py-3 dark:border-slate-700">
          <div class="flex min-w-0 items-center gap-2">
            <component :is="isPdf ? PhFilePdf : isImage ? PhFileImage : PhFileText" class="size-5 shrink-0" aria-hidden="true" />
            <h2 id="document-preview-title" class="truncate text-sm font-semibold tracking-tight sm:shrink-0 sm:text-base">{{ documentTitle }}</h2>
            <span v-if="program?.program_name" class="hidden truncate border-l border-slate-300 pl-3 text-sm font-medium sm:block dark:border-slate-600" :title="program.program_name">
              {{ program.program_name }}
            </span>
          </div>
          <div class="flex items-center gap-1 text-xs font-medium sm:row-span-2 sm:gap-2">
            <template v-if="actualFileUrl">
              <a
                :href="actualFileUrl" target="_blank" rel="noopener noreferrer"
                class="kumo-action" aria-label="Buka di tab baru" title="Buka di tab baru"
              ><PhArrowSquareOut class="size-4" aria-hidden="true" /><span class="hidden sm:inline">Tab baru</span></a>
              <a
                :href="actualFileUrl" :download="document?.file_name || documentTitle"
                class="btn-save min-h-8 px-2.5 py-1 text-ui" aria-label="Unduh berkas" title="Unduh berkas"
              ><PhDownloadSimple class="size-4" aria-hidden="true" /><span class="hidden sm:inline">Unduh</span></a>
            </template>
            <button type="button" autofocus class="kumo-action kumo-ghost size-8 px-0" @click="close">
              <PhX class="size-4" aria-hidden="true" /><span class="sr-only">Tutup</span>
            </button>
          </div>
          <div class="col-span-2 flex min-w-0 items-center gap-2 text-xs text-neutral-600 sm:col-span-1 dark:text-slate-400">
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
        <div v-else class="grid grow place-items-center bg-neutral-50 p-5 dark:bg-slate-950">
          <p v-if="isLoading" role="status" class="flex items-center gap-2 text-sm">
            <PhCircleNotch class="size-4 animate-spin" aria-hidden="true" /> Memuat dokumen…
          </p>
          <KumoNotice v-else-if="actualFileUrl" title="Pratinjau tidak tersedia">
            Unduh berkas untuk membuka format ini.
          </KumoNotice>
          <KumoNotice v-else-if="loadFailed" type="error" title="Berkas gagal dimuat">
            Coba buka kembali dokumen.
          </KumoNotice>
          <KumoNotice v-else>Belum ada berkas yang diunggah untuk {{ documentTitle }}.</KumoNotice>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>

<script setup>
import KumoNotice from '@/components/ui/KumoNotice.vue';
import { PhArrowSquareOut, PhCircleNotch, PhDownloadSimple, PhFileImage, PhFilePdf, PhFileText, PhX } from '@phosphor-icons/vue';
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
