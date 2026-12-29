<script setup>
import { computed } from 'vue';
import { PhSpinner } from '@phosphor-icons/vue';

const props = defineProps({
  label: { type: String, required: true },
  completed: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
});

// Fetch only reports completed requests. A single in-flight file has no byte percentage.
const percent = computed(() => props.total > 1
  ? Math.round(100 * props.completed / props.total)
  : undefined);
</script>

<template>
  <div class="space-y-2.5">
    <div class="flex items-center justify-between gap-3 text-sm">
      <span class="flex min-w-0 items-center gap-2 font-medium text-neutral-900 dark:text-slate-100">
        <PhSpinner class="size-4 shrink-0 motion-safe:animate-spin" aria-hidden="true" />
        {{ label }}
      </span>
      <span v-if="percent !== undefined" class="shrink-0 text-ui tabular-nums text-neutral-600 dark:text-slate-300">
        {{ percent }}%
      </span>
    </div>
    <div role="progressbar" :aria-label="label" :aria-valuenow="percent"
      :aria-valuetext="percent !== undefined ? completed + ' dari ' + total + ' berkas diproses' : undefined"
      class="h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-slate-700">
      <div class="h-full rounded-full bg-blue-600 motion-safe:transition-[width] dark:bg-blue-400"
        :class="{ indeterminate: percent === undefined }"
        :style="percent !== undefined ? { width: percent + '%' } : undefined" />
    </div>
  </div>
</template>

<style scoped>
.indeterminate {
  width: 35%;
}
@media (prefers-reduced-motion: no-preference) {
  .indeterminate {
    animation: transfer 1.4s ease-in-out infinite;
  }
  @keyframes transfer {
    from { transform: translateX(-100%); }
    to { transform: translateX(290%); }
  }
}
</style>
