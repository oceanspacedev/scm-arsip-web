<script setup>
import { computed, useId } from 'vue';
import {
  ComboboxAnchor, ComboboxContent, ComboboxEmpty, ComboboxInput,
  ComboboxItem, ComboboxPortal, ComboboxRoot, ComboboxTrigger,
} from 'reka-ui';

const props = defineProps({
  label: { type: String, required: true },
  options: { type: Array, required: true },
});
const model = defineModel({ type: String, required: true });
const labelId = useId();
const valueId = useId();
const selected = computed(() => props.options.find(option => option.value === model.value));
</script>

<template>
  <ComboboxRoot v-model="model" class="filter-field">
    <span :id="labelId">{{ label }}</span>
    <ComboboxAnchor as-child>
      <ComboboxTrigger
        tabindex="0"
        :aria-labelledby="`${labelId} ${valueId}`"
        :title="selected?.label"
        class="flex h-10 min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#ced4da] bg-white px-3 text-left text-sm text-[#252b31] outline-none focus-visible:border-blue-400 focus-visible:ring-3 focus-visible:ring-blue-500/25 data-[state=open]:border-blue-400 data-[state=open]:ring-3 data-[state=open]:ring-blue-500/25 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
        @keydown.down.prevent="$event.currentTarget.click()"
      >
        <span :id="valueId" class="truncate">{{ selected?.label ?? model }}</span>
        <span aria-hidden="true" class="-mt-1 size-2 shrink-0 rotate-45 border-r-2 border-b-2 border-current"></span>
      </ComboboxTrigger>
    </ComboboxAnchor>
    <ComboboxPortal>
      <ComboboxContent
        position="popper"
        align="start"
        :collision-padding="8"
        :side-offset="-1"
        :aria-label="label"
        class="z-[70] max-h-[var(--reka-combobox-content-available-height)] w-[var(--reka-combobox-trigger-width)] overflow-hidden rounded border border-blue-400 bg-white text-sm text-[#252b31] shadow-md data-[side=bottom]:rounded-t-none data-[side=top]:rounded-b-none dark:bg-slate-800 dark:text-slate-100"
      >
        <div class="shrink-0 p-2">
          <ComboboxInput
            :aria-label="`Cari ${label}`"
            :display-value="() => ''"
            class="h-9 w-full rounded border border-[#ced4da] bg-white px-2.5 text-base outline-none focus:border-blue-400 sm:text-sm dark:border-slate-500 dark:bg-slate-900"
          />
        </div>
        <div class="max-h-[min(14rem,calc(var(--reka-combobox-content-available-height)-3.5rem))] overflow-y-auto overscroll-contain [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:bg-slate-400">
          <ComboboxEmpty class="px-3 py-2 text-xs text-slate-500 dark:text-slate-300">Tidak ada hasil</ComboboxEmpty>
          <ComboboxItem
            v-for="option in options"
            :key="option.value"
            :value="option.value"
            :text-value="option.label"
            class="cursor-pointer px-3 py-2 leading-5 wrap-anywhere outline-none"
            :class="option.value === model
              ? 'bg-[#0d6efd] font-medium text-white'
              : 'data-highlighted:bg-[#e9ecef] dark:data-highlighted:bg-slate-700'"
          >
            {{ option.label }}
          </ComboboxItem>
        </div>
      </ComboboxContent>
    </ComboboxPortal>
  </ComboboxRoot>
</template>
