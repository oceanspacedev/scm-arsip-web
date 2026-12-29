<template>
  <SidebarProvider>
    <AppSidebar @logout="handleLogout" />
    <SidebarInset class="bg-white dark:bg-[#090D16] min-w-0 w-full max-w-full overflow-x-clip transition-colors">
      <header class="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md px-4 w-full transition-[width,height,background-color,border-color] ease-linear">
        <div class="flex items-center gap-2 min-w-0">
          <SidebarTrigger class="-ml-1 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0" />
          <Separator orientation="vertical" class="mr-2 h-4 bg-slate-200 dark:bg-slate-800 shrink-0" />

          <nav aria-label="Navigasi halaman" class="flex min-w-0 items-center gap-2 text-ui text-neutral-600 dark:text-slate-400">
            <router-link to="/dashboard" aria-label="Dashboard" class="shrink-0 hover:text-neutral-950 dark:hover:text-white">
              <PhHouse aria-hidden="true" class="size-4" />
            </router-link>
            <PhCaretRight aria-hidden="true" class="size-3 shrink-0" />
            <span aria-current="page" class="truncate text-neutral-950 dark:text-slate-100">{{ currentRouteName }}</span>
          </nav>
        </div>

        <div class="flex shrink-0 items-center gap-2">
          <time
            :datetime="clockIso"
            :title="clockFullLabel"
            class="hidden items-center gap-1.5 border-r border-neutral-200 pr-3.5 text-ui tabular-nums text-neutral-600 dark:border-slate-800 dark:text-slate-300 sm:inline-flex"
          >
            <PhClock aria-hidden="true" class="size-4 shrink-0 text-neutral-500 dark:text-slate-400" />
            <span class="hidden lg:inline">{{ clockDate }}</span>
            <span class="hidden text-neutral-300 dark:text-slate-600 lg:inline" aria-hidden="true">·</span>
            <span class="font-medium text-neutral-900 dark:text-slate-100">{{ clockTime }}</span>
          </time>
          <span class="hidden items-center gap-2 border-r border-neutral-200 pr-4 text-ui text-neutral-700 dark:border-slate-800 dark:text-slate-200 sm:inline-flex">
            <PhIdentificationBadge aria-hidden="true" class="size-4 text-neutral-500 dark:text-slate-400" /> {{ userRole }}
          </span>
          <button type="button" @click="toggleDark()"
            class="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-neutral-700 hover:bg-neutral-100 dark:text-slate-200 dark:hover:bg-slate-800"
            :aria-label="isDark ? 'Mode terang' : 'Mode gelap'"
            :title="isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'">
            <component :is="isDark ? PhSun : PhMoon" class="size-4" aria-hidden="true" />
          </button>
          <DropdownMenuRoot>
            <DropdownMenuTrigger
              aria-label="Menu akun"
              :title="currentUser?.name || userRole"
              :disabled="isLoggingOut"
              class="group inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-1.5 text-neutral-700 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-neutral-400 disabled:cursor-wait data-[state=open]:bg-neutral-100 dark:text-slate-200 dark:hover:bg-slate-800 dark:data-[state=open]:bg-slate-800"
            >
              <span class="grid size-7 place-items-center rounded-full border border-neutral-200 bg-neutral-100 text-neutral-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <PhUser aria-hidden="true" class="size-4" />
              </span>
              <PhCaretDown aria-hidden="true" class="size-3.5 text-neutral-500 transition-transform group-data-[state=open]:rotate-180 dark:text-slate-400" />
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
              <DropdownMenuContent align="end" :side-offset="6" :collision-padding="12"
                aria-label="Akun pengguna" class="dropdown-panel w-56 max-w-[calc(100vw-24px)] p-1.5">
                <DropdownMenuLabel class="block px-3 py-2.5 wrap-anywhere">
                  <span class="block text-sm font-semibold">{{ currentUser?.name || 'Pengguna' }}</span>
                  <span v-if="currentUser?.email" class="block text-neutral-600 dark:text-slate-400">{{ currentUser.email }}</span>
                  <span class="mt-2 block font-medium text-neutral-700 dark:text-slate-300">{{ userRole }}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator class="my-1 h-px bg-neutral-200 dark:bg-slate-700" />
                <DropdownMenuItem class="dropdown-item gap-2.5 px-3 py-2" :disabled="isLoggingOut" @select="handleLogout">
                  <PhSignOut aria-hidden="true" class="size-4" />
                  Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenuPortal>
          </DropdownMenuRoot>
        </div>
      </header>

      <div class="mx-auto w-full min-w-0 max-w-[1408px] flex-1 p-4 sm:px-6 sm:py-9 xl:px-8">
        <router-view />
      </div>
    </SidebarInset>

    <ImportExcelModal />
    <UserApprovalModal />
    <DocumentUploadPanel />
  </SidebarProvider>
</template>

<script setup>
import { PhCaretDown, PhCaretRight, PhClock, PhHouse, PhIdentificationBadge, PhMoon, PhSignOut, PhSun, PhUser } from '@phosphor-icons/vue';
import {
  DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuPortal,
  DropdownMenuRoot, DropdownMenuSeparator, DropdownMenuTrigger,
} from 'reka-ui';
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useDark, useToggle } from '@vueuse/core';

import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import Separator from '@/components/ui/separator/Separator.vue';
import AppSidebar from './AppSidebar.vue';
import ImportExcelModal from '../programs/ImportExcelModal.vue';
import DocumentUploadPanel from '../programs/DocumentUploadPanel.vue';
import UserApprovalModal from '../auth/UserApprovalModal.vue';
import { useTaxStore } from '../../store/taxStore';

const route = useRoute();
const router = useRouter();
const store = useTaxStore();
const { currentUser, isLoggingOut } = store;

const isDark = useDark({
  selector: 'html',
  attribute: 'class',
  valueDark: 'dark',
  valueLight: '',
  storageKey: 'scm_taxvault_theme'
});
const toggleDark = useToggle(isDark);

const userRole = computed(() => currentUser.value?.role || 'Tamu');

const now = ref(new Date());
let clockTimer = null;

onMounted(() => {
  clockTimer = setInterval(() => {
    now.value = new Date();
  }, 1000);
});

onUnmounted(() => {
  if (clockTimer) clearInterval(clockTimer);
});

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

const fullDateFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const clockTime = computed(() => {
  const d = now.value;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
});

const clockDate = computed(() => dateFormatter.format(now.value));
const clockIso = computed(() => now.value.toISOString());
const clockFullLabel = computed(() => `${fullDateFormatter.format(now.value)} · ${clockTime.value}`);

async function handleLogout() {
  if (isLoggingOut.value) return;
  store.beginLogout();
  if (await store.logout()) {
    await router.replace({ name: 'login' });
  }
}

const currentRouteName = computed(() => {
  const path = route.path;
  if (path === '/dashboard') return 'Dashboard';
  if (path === '/programs') return 'Arsip Program';
  if (path.startsWith('/programs/')) return 'Detail Program';
  if (path === '/history') return 'History';
  if (path === '/users') return 'Manajemen User';
  if (path === '/permissions') return 'Hak Akses & Role';
  if (path === '/master-data') return 'Data Master';
  if (path === '/settings') return 'Pengaturan Sistem';
  return route.name || 'Dokumen Pajak';
});
</script>
