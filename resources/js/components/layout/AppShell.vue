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
          <span class="hidden items-center gap-2 border-r pr-4 text-ui sm:inline-flex">
            <PhIdentificationBadge aria-hidden="true" class="size-4" /> {{ userRole }}
          </span>
          <button type="button" @click="toggleDark()"
            class="inline-flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-neutral-100 dark:hover:bg-slate-800"
            :aria-label="isDark ? 'Mode terang' : 'Mode gelap'"
            :title="isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'">
            <component :is="isDark ? PhSun : PhMoon" class="size-4" aria-hidden="true" />
          </button>
          <DropdownMenuRoot>
            <DropdownMenuTrigger
              aria-label="Menu akun"
              :title="currentUser?.name || userRole"
              :disabled="isLoggingOut"
              class="group inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg px-1.5 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:cursor-wait data-[state=open]:bg-neutral-100 dark:hover:bg-slate-800 dark:data-[state=open]:bg-slate-800"
            >
              <span class="grid size-7 place-items-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-200">
                <PhUser aria-hidden="true" class="size-4" />
              </span>
              <PhCaretDown aria-hidden="true" class="size-3.5 transition-transform group-data-[state=open]:rotate-180" />
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
              <DropdownMenuContent align="end" :side-offset="6" :collision-padding="12"
                aria-label="Akun pengguna" class="dropdown-panel w-56 max-w-[calc(100vw-24px)] p-1.5">
                <DropdownMenuLabel class="block px-3 py-2.5 wrap-anywhere">
                  <span class="block text-sm font-semibold">{{ currentUser?.name || 'Pengguna' }}</span>
                  <span v-if="currentUser?.email" class="block text-neutral-600 dark:text-slate-400">{{ currentUser.email }}</span>
                  <span class="mt-2 block font-medium text-blue-600 dark:text-blue-400">{{ userRole }}</span>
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
import { PhCaretDown, PhCaretRight, PhHouse, PhIdentificationBadge, PhMoon, PhSignOut, PhSun, PhUser } from '@phosphor-icons/vue';
import {
  DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuPortal,
  DropdownMenuRoot, DropdownMenuSeparator, DropdownMenuTrigger,
} from 'reka-ui';
import { computed } from 'vue';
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
