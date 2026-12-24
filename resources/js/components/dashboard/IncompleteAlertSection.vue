<template>
  <section class="bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
    <div class="px-5 py-3.5 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800">
      <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100">
        Dokumen Belum Lengkap
        <span v-if="alertList.length > 0" class="ml-1 text-xs font-normal text-slate-400 dark:text-slate-500 tabular-nums">
          {{ alertList.length }}
        </span>
      </h3>
      <router-link
        to="/programs"
        class="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
      >
        Lihat semua
      </router-link>
    </div>

    <!-- Desktop -->
    <div class="hidden md:block overflow-x-auto">
      <table class="data-table">
        <thead>
          <tr>
            <th>Program</th>
            <th>Dokumen Kurang</th>
            <th>Tanggal</th>
            <th class="text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="alertList.length === 0">
            <td colspan="4" class="text-center">
              Semua program sudah lengkap dokumennya.
            </td>
          </tr>
          <tr
            v-for="item in alertList"
            :key="item.id"
          >
            <td>
              <router-link
                :to="`/programs/${item.id}`"
                class="block max-w-[28rem] truncate font-medium text-blue-700 dark:text-blue-300 hover:underline underline-offset-2"
              >
                {{ item.name }}
              </router-link>
              <span v-if="item.supplier" class="block max-w-[28rem] truncate table-meta mt-0.5">
                {{ item.supplier }}
              </span>
            </td>
            <td class="whitespace-nowrap">
              <span class="inline-flex items-center gap-1.5">
                {{ item.missingDoc }}
              </span>
            </td>
            <td class="whitespace-nowrap tabular-nums">
              {{ item.date }}
            </td>
            <td class="text-right">
              <router-link
                :to="`/programs/${item.id}`"
                class="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              >
                Lihat
              </router-link>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Mobile: satu baris per program, seluruh baris bisa diklik -->
    <div class="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
      <p v-if="alertList.length === 0" class="py-8 px-4 text-center text-xs text-slate-400 dark:text-slate-500">
        Semua program sudah lengkap dokumennya.
      </p>
      <router-link
        v-for="item in alertList"
        :key="item.id"
        :to="`/programs/${item.id}`"
        class="block px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
      >
        <div class="flex items-start justify-between gap-3">
          <p class="min-w-0 text-xs font-medium text-slate-800 dark:text-slate-200 leading-snug">{{ item.name }}</p>
          <span class="shrink-0 text-xs text-slate-400 dark:text-slate-500 tabular-nums">{{ item.date }}</span>
        </div>
        <p v-if="item.supplier" class="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">{{ item.supplier }}</p>
        <p class="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          Kurang: {{ item.missingDoc }}
        </p>
      </router-link>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { useTaxStore, formatDate, getMissingDocuments } from '../../store/taxStore';

const store = useTaxStore();

const alertList = computed(() => {
  const all = store.dashboardPrograms.value || [];
  return all
    .filter(p => {
      const docs = p.documents || [];
      return docs.length < 3;
    })
    .sort((a, b) => {
      // Show programs with 0 docs or 1-2 docs
      const countA = a.documents?.length || 0;
      const countB = b.documents?.length || 0;
      if (countA !== countB) return countA - countB;
      const dateA = new Date(a.program_date || 0);
      const dateB = new Date(b.program_date || 0);
      return dateB - dateA;
    })
    .slice(0, 10)
    .map(p => {
      const missing = getMissingDocuments(p);

      return {
        id: p.id,
        name: p.program_name,
        supplier: p.supplier,
        missingDoc: missing.join(', ') || 'Belum Ada Dokumen',
        date: formatDate(p.program_date)
      };
    });
});
</script>
