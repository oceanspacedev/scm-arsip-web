<script setup lang="ts">
import { PhSidebarSimple } from '@phosphor-icons/vue';
import type { HTMLAttributes } from "vue"

import { cn } from "@/lib/utils"
import { Button } from '@/components/ui/button'
import { useSidebar } from "./utils"

const props = defineProps<{
  class?: HTMLAttributes["class"]
}>()

const { toggleSidebar, isMobile, open, openMobile } = useSidebar()
</script>

<template>
  <Button
    data-sidebar="trigger"
    variant="ghost"
    size="sm"
    :aria-expanded="isMobile ? openMobile : open"
    :class="cn('h-8 px-2', props.class)"
    @click="toggleSidebar"
  >
    <PhSidebarSimple aria-hidden="true" class="size-4" />
    <span class="sr-only">{{ (isMobile ? openMobile : open) ? 'Ciutkan menu' : 'Buka menu' }}</span>
  </Button>
</template>
