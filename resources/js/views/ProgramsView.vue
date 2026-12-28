<template>
  <div class="space-y-7">
    <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-3 min-w-0">
      <div class="min-w-0">
        <h1 class="page-title text-slate-900 dark:text-slate-100">
          Arsip Program
        </h1>
        <p class="text-neutral-600 dark:text-slate-400">
          Daftar program SCM dan kelengkapan dokumen pajaknya.
        </p>
      </div>

      <!-- Action Buttons -->
      <div class="flex flex-wrap items-center gap-2">
        <!-- Unggah invoice & faktur pajak massal: tiap berkas otomatis masuk ke programnya -->
        <button
          v-if="canUploadFinanceDocs"
          type="button"
          class="flex-auto sm:flex-initial data-control inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap hover:bg-neutral-50 dark:hover:bg-slate-800"
          @click="isBulkUploadOpen = true"
        >
          <PhUploadSimple aria-hidden="true" class="size-4 shrink-0" /> Unggah invoice & faktur
        </button>

        <!-- Excel: import & ekspor dalam satu menu (masing-masing sesuai hak akses) -->
        <DropdownMenuRoot v-if="canImportProgram || canExportProgram">
          <DropdownMenuTrigger class="data-control dropdown-trigger flex-auto gap-1.5 sm:flex-initial">
            <PhFileXls aria-hidden="true" class="size-4" /> Excel <PhCaretDown aria-hidden="true" class="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuPortal>
            <DropdownMenuContent align="end" :side-offset="4" :collision-padding="8" aria-label="Excel"
              class="dropdown-panel w-44 p-1.5">
              <DropdownMenuItem v-if="canImportProgram" class="dropdown-item" @select="store.openImportModal()">
                <PhUploadSimple aria-hidden="true" class="size-4" /> Import Excel
              </DropdownMenuItem>
              <DropdownMenuItem v-if="canExportProgram" class="dropdown-item" @select="store.exportToCsv()">
                <PhDownloadSimple aria-hidden="true" class="size-4" /> Ekspor Excel
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenuPortal>
        </DropdownMenuRoot>

        <!-- Tambah Program (Hanya Staff SCM & Admin SCM) -->
        <button
          v-if="canAddProgram"
          type="button"
          class="btn-add w-full sm:w-auto"
          @click="isAddDialogOpen = true"
        >
          <PhPlus aria-hidden="true" class="size-4" /> Tambah program
        </button>
      </div>
    </div>

    <ProgramTable />

    <ProgramFormDialog v-model:open="isAddDialogOpen" />

    <BulkDocumentUploadModal v-model:open="isBulkUploadOpen" />
  </div>
</template>

<script setup>
import { PhCaretDown, PhDownloadSimple, PhFileXls, PhPlus, PhUploadSimple } from '@phosphor-icons/vue';
import { ref, computed } from 'vue';
import { DropdownMenuRoot, DropdownMenuTrigger, DropdownMenuPortal, DropdownMenuContent, DropdownMenuItem } from 'reka-ui';

import ProgramTable from '../components/programs/ProgramTable.vue';
import ProgramFormDialog from '../components/programs/ProgramFormDialog.vue';
import BulkDocumentUploadModal from '../components/programs/BulkDocumentUploadModal.vue';
import { useTaxStore } from '../store/taxStore';

const store = useTaxStore();
const isAddDialogOpen = ref(false);
const isBulkUploadOpen = ref(false);
const canUploadFinanceDocs = computed(() => store.canUploadDoc('invoice') || store.canUploadDoc('faktur_pajak'));
const canAddProgram = computed(() => store.canAddProgram.value);
const canImportProgram = computed(() => store.canImportProgram.value);
const canExportProgram = computed(() => store.canExportProgram.value);
</script>
