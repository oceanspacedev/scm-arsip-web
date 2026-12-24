<template>
  <section class="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-gray-900">
    <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Supplier teratas</h2>
    <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">Berdasarkan total nilai invoice</p>

    <ol v-if="suppliers.length" ref="list" class="mt-5 flex flex-1 flex-col gap-4" :class="{ 'justify-between': suppliers.length >= 4, waiting: !visible }">
      <li v-for="(supplier, i) in suppliers" :key="supplier.name">
        <div class="flex items-baseline justify-between gap-3 text-xs">
          <span class="truncate text-slate-700 dark:text-slate-200" :title="supplier.name">{{ supplier.name }}</span>
          <span class="shrink-0 font-medium text-slate-900 tabular-nums dark:text-slate-100">{{ formatRupiah(supplier.value) }}</span>
        </div>
        <div class="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
          <div class="supplier-bar h-full rounded-full bg-blue-600 dark:bg-blue-400"
            :style="{ width: barWidth(supplier.value), opacity: 1 - i * 0.09, animationDelay: i * 55 + 'ms' }"></div>
        </div>
      </li>
    </ol>
    <p v-else class="my-auto py-10 text-center text-sm text-slate-500 dark:text-slate-400">Belum ada data supplier.</p>
  </section>
</template>

<script setup>
import { useTemplateRef } from 'vue';
import { useElementVisibility } from '@vueuse/core';
import { formatRupiah } from '../../store/taxStore';

const props = defineProps({ suppliers: { type: Array, required: true } });
const visible = useElementVisibility(useTemplateRef('list'));
function barWidth(value) {
  const largest = props.suppliers[0]?.value;
  return largest > 0 ? Math.max(0, value / largest * 100) + '%' : '0%';
}
</script>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .supplier-bar {
    transform-origin: left;
    animation: grow-bar 620ms cubic-bezier(.22, .75, .25, 1) backwards;
    transition: width 420ms cubic-bezier(.22, .75, .25, 1), opacity 320ms;
  }
  .waiting .supplier-bar {
    animation-play-state: paused;
  }
}

@keyframes grow-bar {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}
</style>
