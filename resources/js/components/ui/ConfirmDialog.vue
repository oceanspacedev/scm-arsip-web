<script setup>
import { PhArrowCounterClockwise, PhCircleNotch, PhTrash, PhWarning } from '@phosphor-icons/vue';
import { DialogRoot, DialogPortal, DialogOverlay, DialogContent, DialogTitle, DialogDescription } from 'reka-ui';

const props = defineProps({
  title: { type: String, required: true },
  confirmLabel: { type: String, default: 'Ya, Hapus' },
  busy: Boolean,
  reset: Boolean,
  closeOnBackdrop: Boolean,
});
const emit = defineEmits(['cancel', 'confirm']);

function onBackdrop() {
  if (props.closeOnBackdrop) emit('cancel');
}
</script>

<template>
  <DialogRoot open>
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-[100] grid place-items-center bg-slate-950/40 p-4 backdrop-blur-xs dark:bg-slate-950/75"
        @click.self="onBackdrop">
        <DialogContent role="alertdialog" class="kumo-dialog max-h-[90dvh] w-full max-w-sm overflow-y-auto"
          @escape-key-down.prevent @interact-outside.prevent>
          <div class="space-y-3 p-5">
            <DialogTitle class="flex items-center gap-2 text-base font-semibold tracking-tight">
              <PhWarning weight="fill" aria-hidden="true" class="size-5 shrink-0 text-amber-600 dark:text-amber-400" />
              {{ title }}
            </DialogTitle>
            <DialogDescription class="text-ui wrap-anywhere text-neutral-600 dark:text-slate-300">
              <slot />
            </DialogDescription>
            <dl v-if="$slots.details" class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800 [&_dd]:text-right [&_dd]:wrap-anywhere [&_dt]:text-neutral-500 dark:[&_dt]:text-slate-400">
              <slot name="details" />
            </dl>
          </div>
          <div class="kumo-dialog-actions">
            <button type="button" :disabled="busy" class="kumo-action" @click="emit('cancel')">Batal</button>
            <button type="button" :disabled="busy" class="kumo-action kumo-danger" @click="emit('confirm')">
              <PhCircleNotch v-if="busy" aria-hidden="true" class="size-4 animate-spin" />
              <PhArrowCounterClockwise v-else-if="reset" class="size-4" aria-hidden="true" />
              <PhTrash v-else class="size-4" aria-hidden="true" />
              {{ busy ? 'Memproses…' : confirmLabel }}
            </button>
          </div>
        </DialogContent>
      </DialogOverlay>
    </DialogPortal>
  </DialogRoot>
</template>
