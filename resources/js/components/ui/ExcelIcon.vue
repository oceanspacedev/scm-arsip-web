<template>
  <PhFileXls :class="className" aria-hidden="true" />
</template>

<script setup>
import { PhFileXls } from '@phosphor-icons/vue';

defineProps({
  className: {
    type: String,
    default: 'w-4 h-4 shrink-0'
  }
});
</script>
