<template>
  <canvas ref="canvas" class="block h-full w-full" :aria-label="'Halaman ' + page.pageNumber"></canvas>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useIntersectionObserver } from '@vueuse/core';

const props = defineProps({
  page: { type: Object, required: true },
  scroller: { type: HTMLElement, required: true },
});
const emit = defineEmits(['error']);
const canvas = ref(null);
const visible = ref(false);

// Hanya simpan bitmap halaman yang terlihat atau hampir terlihat.
useIntersectionObserver(canvas, ([entry]) => {
  visible.value = entry.isIntersecting;
}, { root: props.scroller, rootMargin: '600px 0px' });

watch(visible, async (show, previous, onCleanup) => {
  if (!show) return;
  const element = canvas.value;
  const base = props.page.getViewport({ scale: 1 });
  const scale = Math.min(2200 / base.width, Math.sqrt(7000000 / (base.width * base.height)));
  const viewport = props.page.getViewport({ scale });
  element.width = Math.ceil(viewport.width);
  element.height = Math.ceil(viewport.height);
  let task;
  let cancelled = false;
  onCleanup(() => {
    cancelled = true;
    task?.cancel();
    element.width = element.height = 0;
  });
  try {
    task = props.page.render({ canvas: element, viewport });
    await task.promise;
  } catch {
    if (!cancelled) emit('error');
  }
});
</script>
