<template>
  <div v-if="pages.length && !failed" class="viewer-tools flex flex-wrap shrink-0 items-center justify-center gap-1 border-b border-slate-200 py-2 text-xs font-medium tabular-nums sm:gap-4 dark:border-slate-700">
    <div v-if="pdf" class="flex items-center gap-1" aria-label="Navigasi halaman" role="group">
      <button type="button" aria-label="Halaman sebelumnya" :disabled="current <= 1" @click="jump(current - 1)"><PhCaretLeft class="size-4" aria-hidden="true" /></button>
      <span aria-live="polite"><span class="hidden sm:inline">Halaman </span>{{ current }} <span class="text-slate-500 dark:text-slate-400">/ {{ total }}</span></span>
      <button type="button" aria-label="Halaman berikutnya" :disabled="current >= pages.length" @click="jump(current + 1)"><PhCaretRight class="size-4" aria-hidden="true" /></button>
    </div>
    <div class="flex items-center gap-0.5" role="group" aria-label="Perbesaran">
      <button type="button" aria-label="Perkecil" :disabled="percent <= 25" @click="zoom(-1)"><PhMinus class="size-4" aria-hidden="true" /></button>
      <span class="w-11 text-center">{{ percent }}%</span>
      <button type="button" aria-label="Perbesar" :disabled="percent >= 300" @click="zoom(1)"><PhPlus class="size-4" aria-hidden="true" /></button>
    </div>
    <div class="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800" role="group" aria-label="Sesuaikan tampilan">
      <button type="button" :aria-pressed="mode === 'width'" aria-label="Pas lebar" @click="mode = 'width'">
        <span class="hidden sm:inline">Pas lebar</span><span class="sm:hidden">Lebar</span>
      </button>
      <button type="button" :aria-pressed="mode === 'page'" aria-label="Tampilan utuh" @click="mode = 'page'">
        <span class="hidden sm:inline">{{ pdf ? 'Satu halaman' : 'Gambar utuh' }}</span><span class="sm:hidden">Utuh</span>
      </button>
    </div>
  </div>
  <div
    ref="scroller"
    tabindex="0"
    aria-label="Isi dokumen"
    class="relative min-h-0 flex-1 overflow-auto overscroll-contain bg-neutral-100 outline-offset-[-2px] dark:bg-slate-950"
    :class="{ 'snap-y snap-mandatory': mode === 'page' }"
    @scroll.passive="trackPage"
  >
    <div v-if="failed" class="grid h-full place-items-center px-4">
      <KumoNotice type="error" title="Dokumen gagal ditampilkan">
        <a :href="src" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 underline underline-offset-2">
          Buka di tab baru <PhArrowSquareOut class="size-3.5" aria-hidden="true" />
        </a>
      </KumoNotice>
    </div>
    <div v-else-if="!pages.length" role="status" class="flex h-full items-center justify-center gap-2 text-sm"><PhCircleNotch class="size-4 animate-spin" aria-hidden="true" /> Memuat dokumen…</div>
    <div v-else ref="stack" class="flex min-h-full w-max min-w-full flex-col items-center gap-4 p-2 sm:p-4" :class="{ 'sm:gap-8': mode === 'page' }">
      <div
        v-for="(page, i) in pages" :key="i"
        class="grid shrink-0 snap-center place-items-center"
        :style="{ minHeight: height + 'px' }"
      >
        <div class="overflow-hidden bg-white shadow-sm ring-1 ring-slate-900/10" :style="{ width: pageWidth(page) + 'px', aspectRatio: page.ratio }">
          <PdfPreviewPage v-if="pdf" :page="page.pdfPage" :scroller="scroller" @error="failed = true" />
          <img v-else :src="src" :alt="alt" class="block h-full w-full object-contain" @error="failed = true" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { PhCaretLeft, PhCaretRight, PhMinus, PhPlus, PhArrowSquareOut, PhCircleNotch } from '@phosphor-icons/vue';
import KumoNotice from '@/components/ui/KumoNotice.vue';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowReactive, watch } from 'vue';
import { useResizeObserver } from '@vueuse/core';
import PdfPreviewPage from './PdfPreviewPage.vue';

const props = defineProps({ src: String, alt: String, pdf: Boolean });
const scroller = ref(null);
const stack = ref(null);
const pages = shallowReactive([]);
const total = ref(1);
const current = ref(1);
const failed = ref(false);
const mode = ref(props.pdf ? 'width' : 'page');
const scale = ref(1);
const width = ref(0);
const height = ref(0);

function measure() {
  if (!stack.value) return;
  const padding = parseFloat(getComputedStyle(stack.value).paddingLeft) * 2;
  width.value = scroller.value.clientWidth - padding;
  height.value = scroller.value.clientHeight - padding;
}
useResizeObserver(scroller, measure);
watch(stack, measure, { flush: 'post' });

// 100% mengikuti lebar area baca, termasuk saat ukuran jendela berubah.
function pageWidth(page) {
  if (mode.value === 'page') return Math.floor(Math.min(width.value, height.value * page.ratio, page.naturalWidth ?? Infinity));
  return Math.round(width.value * (mode.value === 'width' ? 1 : scale.value));
}

const percent = computed(() => {
  const page = pages[current.value - 1];
  return page && width.value ? Math.round(100 * pageWidth(page) / width.value) : 100;
});

function zoom(direction) {
  const steps = [25, 50, 75, 100, 125, 150, 175, 200, 250, 300];
  const target = direction > 0 ? steps.find(n => n > percent.value) : steps.findLast(n => n < percent.value);
  if (!target) return;
  scale.value = target / 100;
  mode.value = target === 100 ? 'width' : 'custom';
}

function jump(number) {
  const sheet = stack.value?.children[number - 1];
  if (!sheet) return;
  scroller.value.scrollTop = sheet.offsetTop - stack.value.firstElementChild.offsetTop;
  current.value = number;
}

function trackPage() {
  if (!stack.value) return;
  const center = scroller.value.scrollTop + scroller.value.clientHeight / 2;
  const sheets = stack.value.children;
  let i = current.value - 1;
  while (i > 0 && sheets[i].offsetTop > center) i--;
  while (i + 1 < sheets.length && sheets[i + 1].offsetTop <= center) i++;
  current.value = i + 1;
}

// Pertahankan bagian yang sedang dibaca ketika pengguna memperbesar dokumen.
watch([mode, scale, width, height], async () => {
  const box = scroller.value;
  const sheet = stack.value?.children[current.value - 1]?.firstElementChild;
  if (!sheet || !sheet.offsetWidth) return;
  const x = (box.scrollLeft + box.clientWidth / 2 - sheet.offsetLeft) / sheet.offsetWidth;
  const y = (box.scrollTop + box.clientHeight / 2 - sheet.offsetTop) / sheet.offsetHeight;
  await nextTick();
  if (!stack.value) return;
  box.scrollLeft = sheet.offsetLeft + x * sheet.offsetWidth - box.clientWidth / 2;
  if (mode.value === 'page') jump(current.value);
  else box.scrollTop = sheet.offsetTop + y * sheet.offsetHeight - box.clientHeight / 2;
});

let loadingTask;
let disposed = false;
onBeforeUnmount(() => {
  disposed = true;
  loadingTask?.destroy().catch(() => {});
});

onMounted(async () => {
  try {
    if (!props.pdf) {
      const image = new Image();
      image.src = props.src;
      await image.decode();
      pages.push({ naturalWidth: image.naturalWidth, ratio: image.naturalWidth / image.naturalHeight });
      return;
    }

    // Vite menyajikan worker tanpa klien HMR, termasuk saat origin aplikasi dan Vite berbeda.
    const [pdfjs, { default: workerUrl }] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?worker&url'),
    ]);
    if (disposed) return;
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    loadingTask = pdfjs.getDocument({ url: props.src });
    const pdf = await loadingTask.promise;
    total.value = pdf.numPages;
    for (let i = 1; i <= pdf.numPages && !disposed; i++) {
      const pdfPage = await pdf.getPage(i);
      if (disposed) break;
      const viewport = pdfPage.getViewport({ scale: 1 });
      pages.push({ pdfPage, ratio: viewport.width / viewport.height });
    }
  } catch {
    if (!disposed) failed.value = true;
  }
});
</script>

<style scoped>
@reference "../../../css/app.css";

.viewer-tools button {
  @apply flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-md text-ui font-normal leading-none hover:bg-slate-100 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent dark:hover:bg-slate-800;
}

.viewer-tools button[aria-pressed] {
  @apply h-7 px-1.5 text-xs font-medium text-slate-600 sm:px-3 dark:text-slate-300;
}

.viewer-tools button[aria-pressed="true"] {
  @apply bg-white text-blue-700 shadow-sm dark:bg-slate-700 dark:text-blue-300;
}
</style>
