<script setup>
import { computed, useId } from 'vue';
import { PhCaretUpDown, PhCheck, PhMagnifyingGlass } from '@phosphor-icons/vue';
import {
  ComboboxAnchor, ComboboxContent, ComboboxEmpty, ComboboxInput,
  ComboboxItem, ComboboxPortal, ComboboxRoot, ComboboxTrigger,
} from 'reka-ui';

const props = defineProps({
  label: { type: String, required: true },
  options: { type: Array, required: true },
  multiple: { type: Boolean, default: false },
});
const model = defineModel({ type: [String, Array], required: true });
const labelId = useId();
const valueId = useId();

const allOption = computed(() => (props.multiple ? props.options[0] : null));

const selectedValues = computed(() => {
  if (!props.multiple) return [];
  const allVal = allOption.value?.value;
  const list = Array.isArray(model.value) ? model.value : (model.value ? [model.value] : []);
  return list.filter(v => v !== allVal);
});

const triggerLabel = computed(() => {
  if (!props.multiple) {
    return props.options.find(option => option.value === model.value)?.label ?? model.value;
  }
  if (selectedValues.value.length === 0) {
    return allOption.value?.label ?? '';
  }
  return selectedValues.value
    .map(value => props.options.find(option => option.value === value)?.label ?? value)
    .join(', ');
});

function isSelected(option) {
  if (!props.multiple) return option.value === model.value;
  if (allOption.value && option.value === allOption.value.value) {
    return selectedValues.value.length === 0;
  }
  return selectedValues.value.includes(option.value);
}

function handleUpdate(next) {
  if (!props.multiple) {
    model.value = next;
    return;
  }
  const arr = Array.isArray(next) ? next : [];
  if (allOption.value && arr.includes(allOption.value.value)) {
    model.value = [];
    return;
  }
  model.value = arr;
}
</script>

<template>
  <ComboboxRoot
    :model-value="multiple ? selectedValues : model"
    :multiple="multiple"
    class="filter-field"
    @update:model-value="handleUpdate"
  >
    <span :id="labelId">{{ label }}</span>
    <ComboboxAnchor as-child>
      <ComboboxTrigger
        tabindex="0"
        :aria-labelledby="`${labelId} ${valueId}`"
        :title="triggerLabel"
        class="data-control dropdown-trigger"
        @keydown.down.prevent="$event.currentTarget.click()"
      >
        <span :id="valueId" class="truncate">{{ triggerLabel }}</span>
        <span class="flex shrink-0 items-center gap-2">
          <span
            v-if="multiple && selectedValues.length > 1"
            class="rounded-full bg-blue-600/15 px-1.5 py-0.5 text-xs font-semibold leading-none text-blue-600 dark:bg-blue-500/20 dark:text-blue-300"
          >
            {{ selectedValues.length }}
          </span>
          <PhCaretUpDown aria-hidden="true" class="size-4" />
        </span>
      </ComboboxTrigger>
    </ComboboxAnchor>
    <ComboboxPortal>
      <ComboboxContent
        position="popper"
        align="start"
        :collision-padding="8"
        :side-offset="4"
        :aria-label="label"
        class="dropdown-panel w-[var(--reka-combobox-trigger-width)] max-h-[var(--reka-combobox-content-available-height)] overflow-hidden"
      >
        <div class="relative shrink-0 border-b border-neutral-200 dark:border-slate-700">
          <PhMagnifyingGlass class="pointer-events-none absolute top-3 left-3 size-4 text-neutral-500 dark:text-slate-400" aria-hidden="true" />
          <ComboboxInput
            :aria-label="`Cari ${label}`"
            :display-value="() => ''"
            :placeholder="`Cari ${label.toLowerCase()}…`"
            class="h-10 w-full bg-transparent pr-3 pl-9 text-sm outline-none"
          />
        </div>
        <div class="max-h-[min(14rem,calc(var(--reka-combobox-content-available-height)-3.5rem))] overflow-y-auto overscroll-contain p-1.5">
          <ComboboxEmpty class="px-3 py-2 text-xs text-slate-500 dark:text-slate-300">Tidak ada hasil</ComboboxEmpty>
          <ComboboxItem
            v-for="(option, index) in options"
            :key="option.value"
            :value="option.value"
            :text-value="option.label"
            class="dropdown-item"
            :class="{ 'mb-1 border-b border-neutral-100 dark:border-slate-700': multiple && index === 0 }"
          >
            <span
              v-if="multiple"
              aria-hidden="true"
              class="flex size-4 shrink-0 items-center justify-center rounded border transition-colors"
              :class="isSelected(option)
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-300 bg-white dark:border-slate-500 dark:bg-slate-900'"
            >
              <PhCheck v-if="isSelected(option)" class="size-3" />
            </span>
            <span class="min-w-0 flex-1">{{ option.label }}</span>
            <PhCheck v-if="!multiple && isSelected(option)" aria-hidden="true" class="size-4 shrink-0" />
          </ComboboxItem>
        </div>
      </ComboboxContent>
    </ComboboxPortal>
  </ComboboxRoot>
</template>
