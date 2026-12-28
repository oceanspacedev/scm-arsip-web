<template>
  <div class="w-full min-w-0">
    <ProgramToolbar @filter-change="currentPage = 1">
      <template #columns>
        <ProgramColumnPicker :layout="layout"
          @preset="preference = { ...preference, mode: $event }"
          @custom="preference = { mode: 'custom', custom: $event }" />
      </template>
    </ProgramToolbar>
    <!-- Desktop Table Container (hidden md:block) -->
    <div v-if="filteredPrograms.length" class="hidden w-full overflow-x-auto rounded-xl border border-neutral-200 md:block dark:border-slate-700" tabindex="0" role="region" aria-label="Tabel program">
      <table aria-label="Arsip program" class="data-table program-table" :class="{ 'program-summary': compact }">
        <thead>
          <tr class="whitespace-nowrap">
            <th v-for="column in layout.visible" :key="column.key" scope="col" :class="column.classes">
              {{ compact && column.compactLabel ? column.compactLabel : column.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="program in paginatedPrograms"
            :key="program.id"
            class="cursor-pointer"
            @click="goToDetail(program.id)"
          >
            <!-- TANGGAL -->
            <td v-if="shown.date" class="whitespace-nowrap tabular-nums">
              {{ formatDate(program.program_date) }}
            </td>

            <!-- PROGRAM -->
            <td v-if="shown.program" class="min-w-[180px] max-w-[280px]">
              <router-link
                :to="`/programs/${program.id}`"
                class="block whitespace-normal wrap-anywhere font-normal text-inherit underline-offset-2 hover:underline focus-visible:underline"
                :title="program.program_name"
                @click.stop
              >
                {{ program.program_name }}
              </router-link>
              <div v-if="compact" class="table-meta mt-0.5 tabular-nums break-words">
                {{ formatDate(program.program_date) }}
                <span v-if="canViewMasterColumns && program.brand"> · {{ program.brand }}</span>
              </div>
            </td>

            <td v-if="shown.category" class="whitespace-nowrap">
              {{ program.category || 'Logistik' }}
            </td>

            <!-- BRAND -->
            <td v-if="shown.brand" class="whitespace-nowrap">
              {{ program.brand || getProgramBrand(program) }}
            </td>

            <!-- COMPANY NAME -->
            <td v-if="shown.company" class="min-w-[140px] max-w-[200px]">
              <div class="break-words" :title="getProgramCompanyName(program)">
                {{ getProgramCompanyName(program) }}
              </div>
            </td>

            <!-- KODE GUDANG -->
            <td v-if="shown.warehouse" class="max-w-[120px]">
              <div class="truncate tabular-nums" :title="program.kode_gudang || '-'">
                {{ program.kode_gudang || '-' }}
              </div>
            </td>

            <!-- NO. PO/SJ -->
            <td v-if="shown.po" class="whitespace-nowrap tabular-nums">
              {{ getProgramPoSjNumber(program) }}
            </td>

            <!-- SUPPLIER -->
            <td v-if="shown.supplier" class="min-w-[180px] max-w-[260px] whitespace-normal wrap-anywhere">
              <div :title="program.supplier">
                {{ program.supplier }}
              </div>
              <div v-if="compact" class="table-meta mt-0.5" :title="getProgramCompanyName(program)">
                {{ getProgramCompanyName(program) }}
              </div>
              <div v-else-if="program.npwp" class="table-meta mt-0.5 tabular-nums">
                {{ program.npwp }}
              </div>
            </td>

            <td v-if="shown.invoice" class="whitespace-nowrap tabular-nums">
              {{ program.invoice_number || '-' }}
            </td>

            <!-- FAKTUR PAJAK (Tanggal & Nomor) -->
            <td v-if="shown.taxInvoice" class="whitespace-nowrap">
              <div v-if="program.faktur_date" class="tabular-nums">
                {{ formatDate(program.faktur_date) }}
              </div>
              <div v-else class="text-slate-400 dark:text-slate-500">
                -
              </div>
              <div v-if="program.faktur_number" class="table-meta truncate tabular-nums mt-0.5" :title="program.faktur_number">
                {{ program.faktur_number }}
              </div>
            </td>

            <!-- DPP -->
            <td v-if="shown.dpp" class="text-right whitespace-nowrap tabular-nums">
              {{ formatRupiah(program.dpp) }}
            </td>

            <!-- PPN -->
            <td v-if="shown.ppn" class="text-right whitespace-nowrap tabular-nums">
              {{ formatRupiah(program.ppn) }}
            </td>

            <!-- TOTAL PAYMENT -->
            <td v-if="shown.total && !compact" class="text-right whitespace-nowrap tabular-nums">
              {{ formatRupiah(program.total_invoice) }}
            </td>

            <td v-if="shown.total && compact" class="max-w-[190px] text-right tabular-nums wrap-anywhere">
              <div class="whitespace-nowrap">{{ formatRupiah(program.total_invoice) }}</div>
              <div class="table-meta mt-0.5 break-words">{{ program.invoice_number || '-' }}</div>
            </td>

            <!-- STATUS PAYMENT -->
            <td v-if="shown.payment" class="text-center whitespace-nowrap" @click.stop>
              <PaymentStatusBadge
                :status="program.payment_status"
                :options="editPaymentStatusOptions"
                :editable="canEditFinance || isAdmin"
                @change="handleSelectPaymentStatus(program.id, $event)"
              />
            </td>

            <!-- DOKUMEN -->
            <td v-if="shown.documents" class="text-center whitespace-nowrap" @click.stop>
              <div class="inline-flex items-center gap-1">
                <!-- INVOICE -->
                <button
                  type="button"
                  class="px-1.5 py-0.5 rounded-md transition-all select-none active:scale-95"
                  :class="[
                    hasDoc(program, 'invoice')
                      ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer'
                      : (store.canUploadDoc('invoice')
                        ? 'text-slate-600 dark:text-slate-300 border border-dashed border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer'
                        : 'text-slate-300 dark:text-slate-600 border border-dashed border-slate-200 dark:border-slate-800 cursor-not-allowed')
                  ]"
                  :title="hasDoc(program, 'invoice') ? 'Invoice ada - Klik untuk melihat' : (store.canUploadDoc('invoice') ? 'Invoice belum ada - Klik unggah' : 'Invoice belum ada (Khusus Finance/Admin)')"
                  @click="handlePillClick(program, 'invoice', 'Invoice')"
                >
                  IN
                </button>

                <!-- FAKTUR PAJAK -->
                <button
                  type="button"
                  class="px-1.5 py-0.5 rounded-md transition-all select-none active:scale-95"
                  :class="[
                    hasDoc(program, 'faktur_pajak')
                      ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer'
                      : (store.canUploadDoc('faktur_pajak')
                        ? 'text-slate-600 dark:text-slate-300 border border-dashed border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer'
                        : 'text-slate-300 dark:text-slate-600 border border-dashed border-slate-200 dark:border-slate-800 cursor-not-allowed')
                  ]"
                  :title="hasDoc(program, 'faktur_pajak') ? 'Faktur Pajak ada - Klik untuk melihat' : (store.canUploadDoc('faktur_pajak') ? 'Faktur Pajak belum ada - Klik unggah' : 'Faktur Pajak belum ada (Khusus Finance/Admin)')"
                  @click="handlePillClick(program, 'faktur_pajak', 'Faktur Pajak')"
                >
                  FP
                </button>

                <!-- MEMO / DO -->
                <button
                  type="button"
                  class="px-1.5 py-0.5 rounded-md transition-all select-none active:scale-95"
                  :class="[
                    hasDoc(program, 'mou')
                      ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer'
                      : (store.canUploadDoc('mou')
                        ? 'text-slate-600 dark:text-slate-300 border border-dashed border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer'
                        : 'text-slate-300 dark:text-slate-600 border border-dashed border-slate-200 dark:border-slate-800 cursor-not-allowed')
                  ]"
                  :title="hasDoc(program, 'mou') ? 'Memo/DO ada - Klik untuk melihat' : (store.canUploadDoc('mou') ? 'Memo/DO belum ada - Klik unggah' : 'Memo/DO belum ada (Khusus Gudang/Admin)')"
                  @click="handlePillClick(program, 'mou', 'Memo/DO')"
                >
                  DO
                </button>
              </div>
            </td>

            <!-- STATUS KELENGKAPAN -->
            <td v-if="shown.status" class="text-center whitespace-nowrap">
              <DocumentStatusBadge :program="program" />
            </td>

            <!-- AKSI (Sticky right) -->
            <td v-if="shown.actions" class="text-center whitespace-nowrap sticky right-0 z-10" @click.stop>
              <div class="flex items-center justify-center gap-0.5">
                <button
                  type="button"
                  class="row-action"
                  title="Lihat Detail Program"
                  :aria-label="'Lihat detail ' + program.program_name"
                  @click="goToDetail(program.id)"
                >
                  <PhEye aria-hidden="true" />
                </button>
                <button
                  v-if="canEditProgram"
                  type="button"
                  class="row-action"
                  title="Edit Data Program"
                  :aria-label="'Ubah ' + program.program_name"
                  @click="editingProgram = program"
                >
                  <PhNotePencil aria-hidden="true" />
                </button>
                <button
                  v-if="isAdmin"
                  type="button"
                  class="row-action row-action-danger"
                  title="Hapus Program"
                  :aria-label="'Hapus ' + program.program_name"
                  @click="openDeleteConfirm(program)"
                >
                  <PhTrash aria-hidden="true" />
                </button>
              </div>
            </td>
          </tr>

        </tbody>
      </table>
    </div>

    <!-- Mobile Cards List (block md:hidden) - NO horizontal scroll required! -->
    <div v-if="filteredPrograms.length" class="program-cards block text-sm leading-5 tracking-[-0.01em] wrap-anywhere rounded-xl border border-neutral-200 px-4 md:hidden dark:border-slate-800 dark:bg-[#111827] divide-y divide-slate-100 dark:divide-slate-800/60">
      <div
        v-for="program in paginatedPrograms"
        :key="program.id"
        class="py-5 space-y-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
        @click="goToDetail(program.id)"
      >
        <!-- Top Row: Program Name & Status Badge -->
        <div class="flex flex-wrap items-start justify-between gap-2.5">
          <div class="min-w-36 flex-1">
            <router-link
              :to="`/programs/${program.id}`"
              class="block font-normal text-slate-900 hover:underline dark:text-slate-100"
              @click.stop
            >
              {{ program.program_name }}
            </router-link>
            <div class="mt-1 text-xs text-slate-500 dark:text-slate-400">
              <div>
                <span class="tabular-nums">{{ formatDate(program.program_date) }}</span>
                <span class="text-slate-300 dark:text-slate-600 mx-1">·</span>
                <span>{{ program.category }}</span>
              </div>
              <div class="wrap-anywhere">{{ getProgramCompanyName(program) }}</div>
            </div>
          </div>

          <DocumentStatusBadge :program="program" />
        </div>

        <!-- Supplier & Financial Box (Clean compact card) -->
        <div v-if="canViewMasterColumns || canViewFinanceColumns" class="rounded-xl p-3 border border-slate-200 dark:border-slate-800 space-y-2">
          <!-- Supplier -->
          <div v-if="canViewMasterColumns" class="flex items-start justify-between gap-2">
            <span class="text-slate-500 dark:text-slate-400 shrink-0">Supplier:</span>
            <div class="text-right min-w-0">
              <span class="block whitespace-normal wrap-anywhere text-slate-900 dark:text-slate-100">{{ program.supplier }}</span>
              <span class="text-xs text-slate-500 dark:text-slate-400 block tabular-nums">{{ program.npwp || '-' }}</span>
            </div>
          </div>

          <!-- No. PO/SJ & Company -->
          <div v-if="canViewMasterColumns" class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/60 dark:border-slate-800">
            <div>
              <span class="text-slate-500 dark:text-slate-400 block">No. PO/SJ:</span>
              <span class="font-medium text-slate-700 dark:text-slate-300 block tabular-nums">{{ getProgramPoSjNumber(program) }}</span>
            </div>
            <div class="text-right">
              <span class="text-slate-500 dark:text-slate-400 block">Company:</span>
              <span class="font-medium text-slate-700 dark:text-slate-300 block wrap-anywhere max-w-[160px]">{{ getProgramCompanyName(program) }}</span>
            </div>
          </div>

          <!-- No. Invoice & Total Payment -->
          <div v-if="canViewFinanceColumns" class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/60 dark:border-slate-800">
            <div>
              <span class="text-slate-500 dark:text-slate-400 block">No. Invoice</span>
              <span class="font-medium text-slate-700 dark:text-slate-300 block tabular-nums">{{ program.invoice_number || '-' }}</span>
            </div>
            <div class="text-right">
              <div class="flex flex-wrap items-center justify-end gap-1.5 mb-0.5">
                <span class="text-slate-500 dark:text-slate-400 block">Total Payment</span>
                <PaymentStatusBadge
                  :status="program.payment_status"
                  :options="editPaymentStatusOptions"
                  :editable="canEditFinance || isAdmin"
                  @change="handleSelectPaymentStatus(program.id, $event)"
                />
              </div>
              <span class="font-semibold block text-slate-900 dark:text-slate-100 tabular-nums">
                {{ formatRupiah(program.total_invoice) }}
              </span>
            </div>
          </div>

          <!-- Tax Invoice Date & No. FP -->
          <div v-if="canViewFinanceColumns" class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/60 dark:border-slate-800">
            <div>
              <span class="text-slate-500 dark:text-slate-400 block">Tax Invoice Date:</span>
              <span class="font-medium text-slate-700 dark:text-slate-300 block">
                {{ program.faktur_date ? formatDate(program.faktur_date) : '-' }}
              </span>
            </div>
            <div class="text-right" v-if="program.faktur_number">
              <span class="text-slate-500 dark:text-slate-400 block">No. FP:</span>
              <span class="text-slate-700 dark:text-slate-300 block tabular-nums">{{ program.faktur_number }}</span>
            </div>
          </div>

          <!-- DPP & PPN Breakdown -->
          <div v-if="canViewFinanceColumns" class="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-200/60 dark:border-slate-800">
            <div>
              <span class="text-slate-400 dark:text-slate-500">DPP:</span>
              <span class="text-slate-700 dark:text-slate-300 ml-1 tabular-nums">{{ formatRupiah(program.dpp) }}</span>
            </div>
            <div class="text-right">
              <span class="text-slate-400 dark:text-slate-500">PPN:</span>
              <span class="text-slate-700 dark:text-slate-300 font-medium ml-1 tabular-nums">{{ formatRupiah(program.ppn) }}</span>
            </div>
          </div>
        </div>

        <!-- Dokumen Lampiran & Action Buttons Row -->
        <div class="flex flex-wrap items-center justify-between gap-2 pt-1" @click.stop>
          <!-- Dokumen Lampiran Interactive Pills -->
          <div class="flex items-center gap-1.5">
            <span class="text-slate-500 dark:text-slate-400">Dok</span>
            <!-- INVOICE -->
            <button
              type="button"
              class="px-2 py-1 rounded-md font-medium transition-all select-none active:scale-95"
              :class="[
                hasDoc(program, 'invoice')
                  ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer'
                  : (store.canUploadDoc('invoice')
                    ? 'text-slate-600 dark:text-slate-300 border border-dashed border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer'
                    : 'text-slate-300 dark:text-slate-600 border border-dashed border-slate-200 dark:border-slate-800 cursor-not-allowed')
              ]"
              :title="hasDoc(program, 'invoice') ? 'Invoice ada - Klik untuk melihat' : (store.canUploadDoc('invoice') ? 'Invoice belum ada - Klik unggah' : 'Invoice belum ada (Khusus Finance/Admin)')"
              @click="handlePillClick(program, 'invoice', 'Invoice')"
            >
              IN
            </button>

            <!-- FAKTUR PAJAK -->
            <button
              type="button"
              class="px-2 py-1 rounded-md font-medium transition-all select-none active:scale-95"
              :class="[
                hasDoc(program, 'faktur_pajak')
                  ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer'
                  : (store.canUploadDoc('faktur_pajak')
                    ? 'text-slate-600 dark:text-slate-300 border border-dashed border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer'
                    : 'text-slate-300 dark:text-slate-600 border border-dashed border-slate-200 dark:border-slate-800 cursor-not-allowed')
              ]"
              :title="hasDoc(program, 'faktur_pajak') ? 'Faktur Pajak ada - Klik untuk melihat' : (store.canUploadDoc('faktur_pajak') ? 'Faktur Pajak belum ada - Klik unggah' : 'Faktur Pajak belum ada (Khusus Finance/Admin)')"
              @click="handlePillClick(program, 'faktur_pajak', 'Faktur Pajak')"
            >
              FP
            </button>

            <!-- Memo / DO -->
            <button
              type="button"
              class="px-2 py-1 rounded-md font-medium transition-all select-none active:scale-95"
              :class="[
                hasDoc(program, 'mou')
                  ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer'
                  : (store.canUploadDoc('mou')
                    ? 'text-slate-600 dark:text-slate-300 border border-dashed border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer'
                    : 'text-slate-300 dark:text-slate-600 border border-dashed border-slate-200 dark:border-slate-800 cursor-not-allowed')
              ]"
              :title="hasDoc(program, 'mou') ? 'Memo/DO ada - Klik untuk melihat' : (store.canUploadDoc('mou') ? 'Memo/DO belum ada - Klik unggah' : 'Memo/DO belum ada (Khusus Gudang/Admin)')"
              @click="handlePillClick(program, 'mou', 'Memo/DO')"
            >
              DO
            </button>
          </div>

          <!-- Quick Action Buttons -->
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              class="h-8 px-2.5 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium transition-colors flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
              @click="goToDetail(program.id)"
              title="Lihat Detail"
            >
              <span>Detail</span>
            </button>
            <button
              v-if="canEditProgram"
              type="button"
              class="h-8 px-2.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer flex items-center justify-center"
              title="Edit Data Program"
              @click="editingProgram = program"
            >
              Ubah
            </button>
            <button
              v-if="isAdmin"
              type="button"
              class="h-8 px-2.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer flex items-center justify-center"
              title="Hapus Program"
              @click="openDeleteConfirm(program)"
            >
              Hapus
            </button>
          </div>
        </div>
      </div>

    </div>

    <div v-if="!filteredPrograms.length" class="py-12 px-4 text-center">
      <PhMagnifyingGlassMinus aria-hidden="true" class="mx-auto mb-2 size-6 text-neutral-500 dark:text-slate-400" />
      <p class="text-sm font-medium">Tidak ada program ditemukan</p>
      <p class="text-slate-500 dark:text-slate-400 mt-1">Sesuaikan filter atau pencarian.</p>
    </div>

    <footer class="mt-3 text-xs flex flex-wrap items-center justify-between gap-x-4 gap-y-2 tabular-nums text-neutral-600 dark:text-slate-400">
      <span aria-live="polite">
        Menampilkan {{ filteredPrograms.length ? startIndex + 1 + '–' + endIndex : 0 }} dari {{ filteredPrograms.length }}
      </span>
      <div v-if="canViewFinanceColumns" class="order-last flex flex-wrap gap-x-4 gap-y-1 2xl:order-none">
        <span>Total invoice {{ formatRupiah(totals.invoice) }}</span>
        <span>DPP {{ formatRupiah(totals.dpp) }}</span>
        <span>PPN {{ formatRupiah(totals.ppn) }}</span>
      </div>
      <div class="flex max-w-full items-center gap-2">
        <KumoSelect v-model="itemsPerPage" label="Baris per halaman" :options="pageSizes" class="h-8 shrink-0 rounded-md px-2 text-ui" />
        <nav v-if="totalPages > 1" aria-label="Halaman program" class="flex min-w-0 items-center gap-1">
          <button type="button" class="page-button" aria-label="Sebelumnya" :disabled="currentPage === 1" @click="currentPage--">
            <PhCaretLeft aria-hidden="true" class="size-4" />
          </button>
          <span class="whitespace-nowrap sm:hidden">{{ currentPage }} / {{ totalPages }}</span>
          <div class="hidden max-w-56 items-center gap-1 overflow-x-auto sm:flex">
            <button v-for="page in totalPages" :key="page" type="button"
              :aria-current="currentPage === page ? 'page' : undefined"
              class="size-8 shrink-0 cursor-pointer rounded-md hover:bg-neutral-100 aria-[current=page]:bg-neutral-100 aria-[current=page]:text-neutral-950 dark:hover:bg-slate-800 dark:aria-[current=page]:bg-slate-700 dark:aria-[current=page]:text-white"
              @click="currentPage = page">{{ page }}</button>
          </div>
          <button type="button" class="page-button" aria-label="Selanjutnya" :disabled="currentPage >= totalPages" @click="currentPage++">
            <PhCaretRight aria-hidden="true" class="size-4" />
          </button>
        </nav>
      </div>
    </footer>

    <ProgramFormDialog :open="!!editingProgram" :program="editingProgram" @update:open="editingProgram = null" />

    <!-- Delete Confirmation Modal -->
    <ConfirmDialog v-if="programToDelete" title="Hapus program?" close-on-backdrop
      @cancel="programToDelete = null" @confirm="executeDelete">
      Program <strong>{{ programToDelete.program_name }}</strong> akan dihapus. Data yang dihapus tidak dapat dipulihkan.
    </ConfirmDialog>

    <!-- Document Preview Sheet -->
    <DocumentPreviewSheet
      v-model:open="isPreviewOpen"
      :document="activeDocument"
      :program="activeProgram"
    />

    <!-- Document Upload Modal -->
    <DocumentUploadModal
      v-model:open="isUploadOpen"
      :docType="uploadDocType"
      :docLabel="uploadDocLabel"
      @uploaded="handleUploaded"
    />
  </div>
</template>

<script setup>
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';
import KumoSelect from '@/components/ui/KumoSelect.vue';
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useStorage } from '@vueuse/core';
import { PhCaretLeft, PhCaretRight, PhEye, PhMagnifyingGlassMinus, PhNotePencil, PhTrash } from '@phosphor-icons/vue';
import ProgramToolbar from './ProgramToolbar.vue';
import ProgramColumnPicker from './ProgramColumnPicker.vue';
import { programColumns } from '../../utils/programColumns';
import ProgramFormDialog from './ProgramFormDialog.vue';
import PaymentStatusBadge from './PaymentStatusBadge.vue';
import DocumentStatusBadge from './DocumentStatusBadge.vue';
import { paymentStatusOptions } from '../../utils/paymentStatus';

import {
  useTaxStore,
  formatRupiah,
  formatDate,
  getProgramCompanyName,
  getProgramBrand,
  getProgramPoSjNumber,
} from '../../store/taxStore';
import DocumentPreviewSheet from '../detail/DocumentPreviewSheet.vue';
import DocumentUploadModal from '../detail/DocumentUploadModal.vue';

const router = useRouter();
const store = useTaxStore();

const isAdmin = computed(() => store.isAdmin.value);
const canEditProgram = computed(() => store.canEditProgram.value);
const canEditFinance = computed(() => store.canEditFinance.value);
const canViewMasterColumns = computed(() => store.canViewMasterColumns.value);
const canViewFinanceColumns = computed(() => store.canViewFinanceColumns.value);

const editPaymentStatusOptions = computed(() =>
  paymentStatusOptions(store.masterPaymentStatuses.value)
);

async function handleSelectPaymentStatus(programId, newStatus) {
  await store.updatePaymentStatus(programId, newStatus);
}

const filteredPrograms = computed(() => store.filteredPrograms.value);

// Keep the previous compact/full preference until this account makes its own selection.
const legacyAll = useStorage('scm_program_all_columns', false, undefined, { writeDefaults: false });
const preference = useStorage(
  () => 'scm_program_columns_v1_' + store.currentUser.value?.id,
  { mode: legacyAll.value ? 'all' : 'compact', custom: [] },
  undefined, { writeDefaults: false },
);
const layout = computed(() => programColumns({
  master: canViewMasterColumns.value,
  finance: canViewFinanceColumns.value,
}, preference.value));
const compact = computed(() => layout.value.mode === 'compact');
const shown = computed(() => Object.fromEntries(layout.value.visible.map(column => [column.key, true])));

const totals = computed(() => filteredPrograms.value.reduce((sum, program) => {
  sum.invoice += Number(program.total_invoice) || 0;
  sum.dpp += Number(program.dpp) || 0;
  sum.ppn += Number(program.ppn) || 0;
  return sum;
}, { invoice: 0, dpp: 0, ppn: 0 }));

// Pagination
const pageSizes = [10, 15, 25, 50, 100].map(value => ({ value, label: value + ' baris' }));
const itemsPerPage = ref(15);
const currentPage = ref(1);

const totalPages = computed(() => {
  return Math.ceil(filteredPrograms.value.length / itemsPerPage.value) || 1;
});

const startIndex = computed(() => (currentPage.value - 1) * itemsPerPage.value);
const endIndex = computed(() => {
  return Math.min(startIndex.value + itemsPerPage.value, filteredPrograms.value.length);
});

const paginatedPrograms = computed(() => {
  return filteredPrograms.value.slice(startIndex.value, endIndex.value);
});

watch(itemsPerPage, () => { currentPage.value = 1; });
watch(filteredPrograms, () => {
  if (currentPage.value > totalPages.value) currentPage.value = 1;
});

// Document Preview & Upload states
const isPreviewOpen = ref(false);
const activeDocument = ref(null);
const activeProgram = ref(null);

const isUploadOpen = ref(false);
const uploadTargetProgram = ref(null);
const uploadDocType = ref('invoice');
const uploadDocLabel = ref('Invoice');

const editingProgram = ref(null);

// Delete Modal State
const programToDelete = ref(null);

function goToDetail(id) {
  router.push(`/programs/${id}`);
}

function hasDoc(program, docType) {
  if (!program.documents || !Array.isArray(program.documents)) return false;
  return program.documents.some((doc) => doc.document_type === docType);
}

function getDoc(program, docType) {
  if (!program.documents || !Array.isArray(program.documents)) return null;
  return program.documents.find((doc) => doc.document_type === docType);
}

function handlePillClick(program, docType, docLabel) {
  const existingDoc = getDoc(program, docType);
  if (existingDoc) {
    activeProgram.value = program;
    activeDocument.value = existingDoc;
    isPreviewOpen.value = true;
  } else {
    if (!store.canUploadDoc(docType)) {
      const roleName = store.currentUser.value?.role || 'Staff Gudang';
      store.notify(`Role ${roleName} hanya diizinkan mengunggah dokumen Memo/DO.`, 'warning');
      return;
    }
    uploadTargetProgram.value = program;
    uploadDocType.value = docType;
    uploadDocLabel.value = `${docLabel} (${program.program_name})`;
    isUploadOpen.value = true;
  }
}

async function handleUploaded(fileData) {
  if (uploadTargetProgram.value) {
    if (Array.isArray(fileData)) {
      for (const f of fileData) {
        await store.uploadDocument(uploadTargetProgram.value.id, f.docType, f);
      }
    } else {
      await store.uploadDocument(uploadTargetProgram.value.id, fileData.docType, fileData);
    }
    isUploadOpen.value = false;
  }
}

function openDeleteConfirm(program) {
  programToDelete.value = program;
}

async function executeDelete() {
  if (programToDelete.value) {
    await store.deleteProgram(programToDelete.value.id);
    programToDelete.value = null;
  }
}

</script>
