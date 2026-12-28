<script setup>
import { computed } from 'vue';
import KumoSelect from '../ui/KumoSelect.vue';
import { PhCaretUpDown } from '@phosphor-icons/vue';
import { paymentStatus } from '../../utils/paymentStatus';

const props = defineProps({
  status: String,
  options: Array,
  editable: Boolean,
});
defineEmits(['change']);

const badge = computed(() => paymentStatus(props.status));
const choices = computed(() => props.options?.some(opt => opt.value === badge.value)
  ? props.options
  : [badge.value, ...(props.options ?? [])]);
</script>

<template>
  <span
    class="program-status relative focus-within:ring-2 focus-within:ring-[color:var(--status-color)] focus-within:ring-offset-2"
    :class="[badge.color, { 'hover:brightness-90': editable }]"
    @click.stop
  >
    <KumoSelect v-if="editable && options" inline label="Status Payment" title="Ubah Status Payment"
      :model-value="badge.value" :options="choices" class="rounded-sm focus-visible:outline-none"
      @update:model-value="$emit('change', $event)">
      {{ badge.label }}
      <PhCaretUpDown aria-hidden="true" class="size-3.5" />
    </KumoSelect>
    <template v-else>{{ badge.label }}</template>
  </span>
</template>

