<script setup>
import { PhMinus } from '@phosphor-icons/vue'
import { cn } from '@/lib/utils'

const props = defineProps({
  class: { type: [String, Object, Array], default: undefined },
})
</script>

<template>
  <div role="separator" :class="cn('flex items-center text-slate-400 px-1', props.class)">
    <PhMinus weight="bold" aria-hidden="true" class="w-4 h-4" />
  </div>
</template>
