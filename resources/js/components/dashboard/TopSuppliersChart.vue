<template>
  <section class="dashboard-panel flex flex-col">
    <h2 class="dashboard-heading">Supplier teratas</h2>
    <p class="dashboard-caption">Berdasarkan total nilai invoice</p>

    <ol v-if="suppliers.length" ref="list" class="mt-5 flex flex-1 flex-col gap-4"
      :class="{ 'justify-between': suppliers.length >= 4, waiting: !visible }">
      <li v-for="(supplier, i) in suppliers" :key="supplier.name">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-ui">
          <span class="min-w-0 flex-[1_1_9rem] wrap-anywhere text-neutral-700 dark:text-slate-200">{{ supplier.name }}</span>
          <span class="font-medium tabular-nums wrap-anywhere text-neutral-950 dark:text-slate-100">{{ formatRupiah(supplier.value) }}</span>
        </div>
        <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-100 dark:bg-slate-800" aria-hidden="true">
          <div class="supplier-bar h-full rounded-full bg-blue-600 dark:bg-blue-400"
            :style="{ width: barWidth(supplier.value), opacity: 1 - i * 0.09, animationDelay: i * 55 + 'ms' }"></div>
        </div>
      </li>
    </ol>
    <div v-else class="my-auto py-10 text-center text-sm text-neutral-600 dark:text-slate-400">
      Belum ada data supplier.
    </div>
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
