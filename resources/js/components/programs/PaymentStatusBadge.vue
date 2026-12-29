<script setup>
import { computed } from 'vue';
import KumoSelect from '../ui/KumoSelect.vue';
import { paymentStatus } from '../../utils/paymentStatus';

const props = defineProps({
  status: String,
  options: Array,
  editable: Boolean,
});
defineEmits(['change']);

const badge = computed(() => paymentStatus(props.status));
const choices = computed(() => {
  const current = badge.value;
  const options = props.options ?? [];
  return options.some(option => option.value === current.value) ? options : [current, ...options];
});
</script>

<template>
  <span class="inline-flex max-w-full align-middle" @click.stop>
    <KumoSelect v-if="editable && options" inline label="Status Payment" title="Ubah Status Payment"
      :model-value="badge.value" :options="choices" class="program-status" :class="badge.color"
      @update:model-value="$emit('change', $event)">
      {{ badge.label }}
    </KumoSelect>
    <span v-else class="program-status" :class="badge.color">{{ badge.label }}</span>
  </span>
</template>

