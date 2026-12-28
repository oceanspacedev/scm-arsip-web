<script setup>
import { computed } from 'vue';
import { PhColumns, PhX } from '@phosphor-icons/vue';
import { PopoverRoot, PopoverTrigger, PopoverPortal, PopoverContent, PopoverClose } from 'reka-ui';

const props = defineProps({ layout: { type: Object, required: true } });
const emit = defineEmits(['preset', 'custom']);
const selected = computed(() => props.layout.visible.map(column => column.key));
const presets = [
  { mode: 'compact', label: 'Ringkas' },
  { mode: 'all', label: 'Semua kolom' },
  { mode: 'custom', label: 'Pilihan saya' },
];

function toggle(key, checked) {
  const next = selected.value.filter(value => value !== key);
  if (checked) next.push(key);
  if (next.length) emit('custom', next);
}
</script>

<template>
  <PopoverRoot>
    <PopoverTrigger class="data-control hidden cursor-pointer items-center gap-2 hover:bg-neutral-50 md:inline-flex dark:hover:bg-slate-700">
      <PhColumns aria-hidden="true" class="size-4" />
      Kolom
      <span class="text-xs tabular-nums text-neutral-500 dark:text-slate-400">{{ selected.length }}/{{ layout.available.length }}</span>
    </PopoverTrigger>
    <PopoverPortal>
      <PopoverContent align="start" :side-offset="4" :collision-padding="12" aria-label="Pilih kolom"
        class="dropdown-panel w-[24rem] max-w-[calc(100vw-24px)] max-h-[var(--reka-popover-content-available-height)] overflow-y-auto p-3 text-sm">
        <div class="flex items-center justify-between pl-1">
          <h2 class="font-semibold">Pilih kolom</h2>
          <PopoverClose aria-label="Tutup pilihan kolom" class="cursor-pointer rounded-md p-1.5 hover:bg-neutral-100 dark:hover:bg-slate-800">
            <PhX aria-hidden="true" class="size-4" />
          </PopoverClose>
        </div>
        <div class="my-2 flex gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-slate-800">
          <button v-for="preset in presets" :key="preset.mode" type="button"
            :aria-pressed="layout.mode === preset.mode"
            :disabled="preset.mode === 'custom' && !layout.hasCustom"
            class="flex-1 cursor-pointer rounded-md py-1.5 text-ui font-medium aria-pressed:bg-white aria-pressed:shadow-sm disabled:cursor-default disabled:opacity-50 dark:aria-pressed:bg-slate-700"
            @click="emit('preset', preset.mode)">
            {{ preset.label }}
          </button>
        </div>
        <div class="grid grid-cols-2 gap-x-2">
          <label v-for="column in layout.available" :key="column.key"
            class="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-2 text-ui font-medium hover:bg-neutral-50 dark:hover:bg-slate-800">
            <input type="checkbox" class="size-4 cursor-pointer accent-blue-600 disabled:cursor-default"
              :checked="selected.includes(column.key)"
              :disabled="selected.length === 1 && selected.includes(column.key)"
              @change="toggle(column.key, $event.target.checked)" />
            {{ column.label }}
          </label>
        </div>
        <p class="mt-2 border-t px-1 pt-3 text-xs text-neutral-500 dark:text-slate-400" aria-live="polite">
          {{ selected.length === 1 ? 'Pilih minimal satu kolom.' : 'Pilihan otomatis tersimpan di browser ini.' }}
        </p>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>
