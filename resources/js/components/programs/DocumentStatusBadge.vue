<script setup>
import { computed } from 'vue';
import { getCompleteness, getMissingDocuments } from '../../store/taxStore';

const props = defineProps({
  program: { type: Object, required: true },
  detailed: Boolean,
});

const colors = ['status-red', 'status-amber', 'status-blue', 'status-green'];
const progress = computed(() => getCompleteness(props.program));
const description = computed(() => {
  const missing = getMissingDocuments(props.program);
  if (!missing.length) return 'Dokumen Lengkap';
  if (missing.length === progress.value.total) return 'Belum Ada Dokumen';
  return 'Kurang ' + missing.join(' dan ');
});
const label = computed(() => {
  const { count, total, status } = progress.value;
  if (props.detailed) return count === 1 ? 'Kurang 2 Dokumen' : description.value;
  return count > 0 && count < total ? `${status} (${count}/${total})` : status;
});
</script>

<template>
  <span class="program-status shrink-0" :class="colors[progress.count]" :title="description">
    {{ label }}
  </span>
</template>
