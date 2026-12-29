<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/40 dark:bg-black/70 backdrop-blur-[2px]"
        @click.self="handleBackdropClick"
      >
        <Transition
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0 scale-98 translate-y-2"
          enter-to-class="opacity-100 scale-100 translate-y-0"
          leave-active-class="transition duration-150 ease-in"
          leave-from-class="opacity-100 scale-100 translate-y-0"
          leave-to-class="opacity-0 scale-98 translate-y-2"
        >
          <div role="dialog" aria-modal="true" :aria-labelledby="titleId"
            :class="[
              'kumo-dialog w-full overflow-hidden flex flex-col max-h-[90dvh]',
              maxWidthClass
            ]"
          >
            <!-- Header -->
            <div class="flex shrink-0 items-start justify-between gap-4 px-5 pt-5">
              <div class="min-w-0 wrap-anywhere">
                <h3 :id="titleId" class="flex items-center gap-2 text-base font-semibold tracking-tight">
                  <slot name="icon" />
                  {{ title }}
                </h3>
                <p v-if="description" class="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
                  {{ description }}
                </p>
              </div>
              <button
                type="button"
                class="kumo-action kumo-ghost -mt-1 -mr-1 size-8 px-0"
                @click="close"
              >
                <PhX class="size-4" aria-hidden="true" /><span class="sr-only">Tutup</span>
              </button>
            </div>

            <!-- Body -->
            <div class="px-5 py-5 overflow-y-auto flex-1 text-slate-800 dark:text-slate-200">
              <slot />
            </div>

            <!-- Footer -->
            <div
              v-if="$slots.footer"
              class="kumo-dialog-actions"
            >
              <slot name="footer" />
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { PhX } from '@phosphor-icons/vue';
import { computed, onMounted, onUnmounted, useId, watch } from 'vue';

const props = defineProps({
  open: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  maxWidth: {
    type: String,
    default: 'max-w-lg' // max-w-md, max-w-lg, max-w-xl, max-w-2xl, max-w-3xl, max-w-4xl
  },
  closeOnBackdrop: {
    type: Boolean,
    default: true
  }
});

const emit = defineEmits(['update:open', 'close']);

const titleId = useId();
const maxWidthClass = computed(() => props.maxWidth);

function close() {
  emit('update:open', false);
  emit('close');
}

function handleBackdropClick() {
  if (props.closeOnBackdrop) {
    close();
  }
}

function handleKeydown(e) {
  if (e.key === 'Escape' && props.open) {
    close();
  }
}

watch(() => props.open, (val) => {
  if (val) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
});

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  document.body.style.overflow = '';
});
</script>
