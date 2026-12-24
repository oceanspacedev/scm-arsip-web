<template>
  <Teleport to="body">
    <div class="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm pointer-events-none">
      <div
        v-if="notification"
        :class="[
          'pointer-events-auto flex items-start gap-3 p-3.5 bg-white rounded-lg border shadow-lg text-sm',
          borderClass
        ]"
      >
        <div class="flex-1 pr-2">
          <p class="font-medium text-[#17201E] leading-snug">
            {{ notification.message }}
          </p>
        </div>

        <button
          type="button"
          class="text-[#66736F] hover:text-[#17201E] p-0.5 rounded cursor-pointer"
          @click="dismiss"
        >
          Tutup
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue';

import { useTaxStore } from '../../store/taxStore';

const store = useTaxStore();
const notification = computed(() => store.state.activeNotification);

const borderClass = computed(() => {
  if (!notification.value) return 'border-[#DDE4E1]';
  if (notification.value.type === 'success') return 'border-[#BBF7D0]';
  if (notification.value.type === 'warning') return 'border-[#FDE68A]';
  return 'border-[#CCFBF1]';
});

function dismiss() {
  store.state.activeNotification = null;
}
</script>
