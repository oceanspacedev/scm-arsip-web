<template>
  <dl class="grid grid-cols-1 gap-3 @[325px]/dashboard:grid-cols-2 @[850px]/dashboard:grid-cols-4 @[1000px]/dashboard:gap-4">
    <div v-for="card in cards" :key="card.label" class="@container rounded-xl border border-slate-200 bg-white p-3 @[450px]/dashboard:p-4 dark:border-slate-800 dark:bg-gray-900">
      <dt class="text-xs font-medium text-slate-600 dark:text-slate-300">{{ card.label }}</dt>
      <dd class="my-1.5 text-[clamp(0.875rem,9cqw,1.375rem)] font-semibold tracking-tight text-slate-900 tabular-nums dark:text-white">
        <template v-if="card.amount !== undefined">
          <span aria-hidden="true">{{ formatRupiah(card.amount * progress) }}</span>
          <span class="sr-only">{{ card.value }}</span>
        </template>
        <template v-else>{{ card.value }}</template>
      </dd>
      <dd class="hidden @[450px]/dashboard:block text-xs text-slate-500 dark:text-slate-400">{{ card.note }}</dd>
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
