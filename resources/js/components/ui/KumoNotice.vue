<script setup>
import { computed } from 'vue';
import { PhCheckCircle, PhInfo, PhWarning, PhWarningOctagon, PhX } from '@phosphor-icons/vue';

const props = defineProps({
  type: { type: String, default: 'info' },
  title: String,
  toast: Boolean,
  dismissible: Boolean,
});
defineEmits(['dismiss']);

const variants = {
  success: { icon: PhCheckCircle, label: 'Berhasil', tone: 'text-emerald-700 dark:text-emerald-300' },
  error: { icon: PhWarningOctagon, label: 'Terjadi kesalahan', tone: 'text-rose-700 dark:text-rose-300' },
  warning: { icon: PhWarning, label: 'Perhatian', tone: 'text-amber-800 dark:text-amber-300' },
  info: { icon: PhInfo, label: 'Informasi', tone: 'text-blue-700 dark:text-blue-300' },
};
const variant = computed(() => variants[props.type] ?? variants.info);
</script>

<template>
  <div
    :role="type === 'error' ? 'alert' : 'status'" aria-atomic="true"
    class="kumo-notice text-left"
    :class="[variant.tone, toast ? 'rounded-xl shadow-lg' : 'rounded-lg']"
  >
    <div class="flex items-start gap-2.5 px-4 py-3">
      <component :is="variant.icon" weight="fill" aria-hidden="true" class="mt-0.5 size-4 shrink-0" />
      <div class="min-w-0 flex-1 wrap-anywhere">
        <p v-if="title || toast" class="text-ui font-semibold">{{ title || variant.label }}</p>
        <div class="text-xs leading-relaxed text-neutral-700 dark:text-slate-200">
          <slot />
        </div>
      </div>
      <button v-if="dismissible" type="button" aria-label="Tutup notifikasi"
        class="-mt-1 -mr-2 grid size-7 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-current/10 focus-visible:outline-2"
        @click="$emit('dismiss')">
        <PhX class="size-3.5" aria-hidden="true" />
      </button>
    </div>
    <slot name="details" />
  </div>
</template>

<style scoped>
.kumo-notice {
  background: color-mix(in srgb, currentColor 4%, white);
  border: 1px solid color-mix(in srgb, currentColor 24%, transparent);
}
.dark .kumo-notice {
  background: color-mix(in srgb, currentColor 7%, #0f172a);
}
</style>
