<template>
  <dl class="grid grid-cols-1 gap-3 @[480px]/dashboard:grid-cols-2 @[976px]/dashboard:grid-cols-4 @[1100px]/dashboard:gap-4">
    <div v-for="card in cards" :key="card.label"
      class="grid min-w-0 grid-cols-[auto_1fr] grid-rows-[auto_1fr] rounded-xl border border-neutral-200 bg-neutral-50 shadow-xs @[480px]/dashboard:grid-cols-1 dark:border-slate-700 dark:bg-slate-800">
      <dt class="self-center px-4 py-2.5 text-ui font-medium text-neutral-700 dark:text-slate-200">
        {{ card.label }}
      </dt>
      <dd class="col-span-full row-start-2 flex min-w-0 flex-col justify-center rounded-[11px] bg-white px-4 py-3 shadow-[0_-1px_0_rgb(0_0_0/0.06)] dark:bg-slate-900 dark:shadow-[0_-1px_0_rgb(255_255_255/0.08)]">
        <div class="text-2xl font-semibold tracking-tight tabular-nums wrap-anywhere text-neutral-950 dark:text-white">
          <template v-if="card.amount !== undefined">
            <span aria-hidden="true">{{ formatRupiah(card.amount * progress) }}</span>
            <span class="sr-only">{{ card.value }}</span>
          </template>
          <template v-else>{{ card.value }}</template>
        </div>
        <span class="dashboard-caption hidden @[480px]/dashboard:block">{{ card.note }}</span>
      </dd>
      <dd class="self-center pr-4 text-right text-xs text-neutral-600 @[480px]/dashboard:hidden dark:text-slate-400">{{ card.note }}</dd>
    </div>
  </dl>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { usePreferredReducedMotion, useTransition } from '@vueuse/core';
import { formatRupiah } from '../../store/taxStore';

const props = defineProps({ metrics: { type: Object, required: true } });
const motion = usePreferredReducedMotion();
const target = ref(motion.value === 'reduce' ? 1 : 0);
const progress = useTransition(target, {
  duration: 1150,
  easing: [0.22, 0.68, 0.32, 1],
  disabled: () => motion.value === 'reduce',
});

// Mulai sekali saat data pertama tersedia, termasuk jika arsip dimuat lewat API.
watch(() => props.metrics.totalPrograms, count => {
  if (count > 0) target.value = 1;
}, { immediate: true });

const cards = computed(() => {
  const { totalInvoice, totalDpp, totalPpn, totalPrograms, lengkapCount } = props.metrics;
  const ready = totalPrograms ? Math.round(100 * lengkapCount / totalPrograms) : 0;
  return [
    { label: 'Total invoice', amount: totalInvoice, value: formatRupiah(totalInvoice), note: `${totalPrograms} program` },
    { label: 'Total DPP', amount: totalDpp, value: formatRupiah(totalDpp), note: 'Dasar pengenaan pajak' },
    { label: 'Total PPN', amount: totalPpn, value: formatRupiah(totalPpn), note: 'Pajak pertambahan nilai' },
    { label: 'Siap audit', value: `${lengkapCount} / ${totalPrograms}`, note: `${ready}% program lengkap` },
  ];
});
</script>
