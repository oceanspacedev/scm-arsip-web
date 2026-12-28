<script setup>
import { computed, ref, useId } from 'vue';
import { PhCaretUpDown, PhCheck } from '@phosphor-icons/vue';
import {
  SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectPortal,
  SelectRoot, SelectTrigger, SelectViewport,
} from 'reka-ui';

defineOptions({ inheritAttrs: false });
const props = defineProps({
  modelValue: [String, Number],
  options: { type: Array, required: true },
  label: { type: String, required: true },
  placeholder: { type: String, default: 'Pilih…' },
  required: Boolean,
  disabled: Boolean,
  inline: Boolean,
});
const emit = defineEmits(['update:modelValue', 'change']);
const fieldId = useId();
const open = ref(false);

// Reka reserves "" for its placeholder. An empty filter is a real choice.
const items = computed(() => props.options.map(option => {
  const item = typeof option === 'object' ? option : { value: option, label: option };
  return { ...item, key: item.value === '' ? fieldId : item.value };
}));
const current = computed(() => items.value.find(item => item.value === props.modelValue));

function select(key) {
  const item = items.value.find(option => option.key === key);
  if (!item || item.disabled || item.value === props.modelValue) return;
  emit('update:modelValue', item.value);
  emit('change', item.value);
}
</script>

<template>
  <SelectRoot
    v-model:open="open"
    :model-value="current?.key ?? null"
    :name="required ? fieldId : undefined"
    :required="required"
    :disabled="disabled"
    @update:model-value="select"
  >
    <SelectTrigger v-bind="$attrs" :aria-label="label"
      :class="inline ? 'inline-flex cursor-pointer items-center gap-1' : 'data-control dropdown-trigger'">
      <slot>
        <span class="min-w-0 truncate">{{ current?.label ?? placeholder }}</span>
        <PhCaretUpDown aria-hidden="true" class="size-4 shrink-0 text-neutral-500 dark:text-slate-400" />
      </slot>
    </SelectTrigger>
    <SelectPortal>
      <SelectContent position="popper" align="start" :side-offset="4" :collision-padding="8"
        :aria-label="label" class="dropdown-panel select-panel" @keydown.esc.stop="open = false">
        <SelectViewport class="min-h-0 overscroll-contain p-1.5">
          <SelectItem v-for="item in items" :key="item.key" :value="item.key"
            :disabled="item.disabled" :text-value="String(item.label)" class="dropdown-item">
            <SelectItemText class="min-w-0 flex-1 wrap-anywhere">{{ item.label }}</SelectItemText>
            <SelectItemIndicator class="shrink-0">
              <PhCheck aria-hidden="true" class="size-4" />
            </SelectItemIndicator>
          </SelectItem>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>
