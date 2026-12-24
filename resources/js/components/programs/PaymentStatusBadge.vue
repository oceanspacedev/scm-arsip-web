<script setup>
import { computed } from 'vue';
import { ChevronDown } from '@lucide/vue';
import { paymentStatus } from '../../utils/paymentStatus';

const props = defineProps({
  status: String,
  options: Array,
  editable: Boolean,
});
defineEmits(['change']);

const badge = computed(() => paymentStatus(props.status));
</script>

<template>
  <span
    class="program-status relative focus-within:ring-2 focus-within:ring-[color:var(--status-color)] focus-within:ring-offset-2"
    :class="[badge.color, { 'hover:brightness-90': editable }]"
    @click.stop
  >
    {{ badge.label }}
    <ChevronDown v-if="editable && options" aria-hidden="true" class="size-3.5" />
    <select
      v-if="options"
      :value="badge.value"
      :disabled="!editable"
      aria-label="Status Payment"
      :title="editable ? 'Ubah Status Payment' : badge.label"
      class="absolute inset-0 h-full w-full cursor-pointer bg-white text-slate-900 opacity-0 disabled:cursor-default"
      @change="$emit('change', $event.target.value)"
    >
      <option v-if="!options.some(opt => opt.value === badge.value)" :value="badge.value">{{ badge.label }}</option>
      <option v-for="opt in options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
    </select>
  </span>
</template>

