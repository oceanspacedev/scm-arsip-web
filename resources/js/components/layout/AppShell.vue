<template>
  <SidebarProvider>
    <AppSidebar />
    <SidebarInset class="bg-[#f8f8f8] dark:bg-[#090D16] min-w-0 w-full max-w-full overflow-x-clip transition-colors">
      <header class="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md px-4 w-full transition-[width,height,background-color,border-color] ease-linear">
        <div class="flex items-center gap-2 min-w-0">
          <SidebarTrigger class="-ml-1 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0" />
          <Separator orientation="vertical" class="mr-2 h-4 bg-slate-200 dark:bg-slate-800 shrink-0" />

          <nav class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium select-none truncate">
            <router-link to="/dashboard" class="hover:text-slate-800 dark:hover:text-slate-200 transition-colors shrink-0">
              TaxVault
            </router-link>
            <span aria-hidden="true">/</span>
            <span class="text-slate-900 dark:text-slate-100 font-semibold truncate">{{ currentRouteName }}</span>
          </nav>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <button
            type="button"
            class="h-8 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700/80 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer focus:outline-hidden"
            :title="isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'"
            @click="toggleDark()"
          >
            {{ isDark ? 'Mode terang' : 'Mode gelap' }}
          </button>

          <div class="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 select-none">
            <span>{{ userRole }}</span>
          </div>
        </div>
      </header>

      <div class="flex-1 min-w-0 w-full max-w-full p-4 overflow-x-clip" :class="wideTable ? '2xl:p-5' : 'sm:p-6 lg:p-7'">
        <div class="w-full mx-auto min-w-0" :class="{ 'max-w-[1600px]': !wideTable }">
          <router-view />
        </div>
      </div>
    </SidebarInset>

    <ImportExcelModal />
    <UserApprovalModal />
    <DocumentUploadPanel />
  </SidebarProvider>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useDark, useToggle } from '@vueuse/core';

import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import Separator from '@/components/ui/separator/Separator.vue';
import AppSidebar from './AppSidebar.vue';
import ImportExcelModal from '../programs/ImportExcelModal.vue';
import DocumentUploadPanel from '../programs/DocumentUploadPanel.vue';
import UserApprovalModal from '../auth/UserApprovalModal.vue';
import { useTaxStore } from '../../store/taxStore';

const route = useRoute();
const wideTable = computed(() => ['programs', 'history'].includes(route.name));
const store = useTaxStore();

const isDark = useDark({
  selector: 'html',
  attribute: 'class',
  valueDark: 'dark',
  valueLight: '',
  storageKey: 'scm_taxvault_theme'
});
const toggleDark = useToggle(isDark);

const userRole = computed(() => store.currentUser.value?.role || 'Tamu');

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
