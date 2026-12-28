<script setup>
import { computed } from 'vue';
import { useTaxStore } from '../../store/taxStore';
import KumoNotice from './KumoNotice.vue';

const store = useTaxStore();
const notification = computed(() => store.state.activeNotification);
</script>

<template>
  <Teleport to="body">
    <div class="pointer-events-none fixed right-4 bottom-4 z-[110] w-[calc(100%-2rem)] sm:right-8 sm:bottom-8 sm:w-[340px]">
      <Transition
        enter-active-class="motion-safe:transition motion-safe:duration-200"
        enter-from-class="opacity-0 motion-safe:translate-y-2"
        leave-active-class="motion-safe:transition motion-safe:duration-150"
        leave-to-class="opacity-0 motion-safe:translate-y-2"
      >
        <KumoNotice v-if="notification" :type="notification.type" toast dismissible
          class="pointer-events-auto max-h-[60dvh] overflow-y-auto"
          @dismiss="store.state.activeNotification = null">
          {{ notification.message }}
        </KumoNotice>
      </Transition>
    </div>
  </Teleport>
</template>
