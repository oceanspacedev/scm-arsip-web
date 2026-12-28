<template>
  <section class="dashboard-panel overflow-hidden p-0">
    <header class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <h2 class="dashboard-heading flex items-center gap-2">
        Dokumen belum lengkap
        <span v-if="alertList.length" class="rounded-md bg-neutral-100 px-1.5 py-0.5 text-xs font-medium tracking-normal tabular-nums text-neutral-700 dark:bg-slate-800 dark:text-slate-200">
          {{ alertList.length }}
        </span>
      </h2>
      <router-link to="/programs" class="kumo-action">
        Lihat semua <PhArrowRight class="size-3.5" aria-hidden="true" />
      </router-link>
    </header>

    <p v-if="!alertList.length" class="border-t border-neutral-200 px-4 py-8 text-center text-sm text-neutral-600 dark:border-slate-700 dark:text-slate-300">
      Semua program sudah lengkap dokumennya.
    </p>
    <template v-else>
      <table class="data-table hidden table-fixed border-t border-neutral-200 @[700px]/dashboard:table dark:border-slate-700">
        <thead>
          <tr>
            <th scope="col">Program</th>
            <th scope="col" class="w-[30%]">Dokumen yang kurang</th>
            <th scope="col" class="w-32">Tanggal</th>
            <th scope="col" class="w-24 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in alertList" :key="item.id">
            <td class="wrap-anywhere">
              <router-link :to="`/programs/${item.id}`" class="text-inherit underline-offset-2 hover:underline focus-visible:underline">
                {{ item.name }}
              </router-link>
              <span v-if="item.supplier" class="table-meta mt-0.5 block">{{ item.supplier }}</span>
            </td>
            <td class="wrap-anywhere">{{ item.missingDoc }}</td>
            <td class="whitespace-nowrap tabular-nums">{{ item.date }}</td>
            <td class="text-right">
              <router-link :to="`/programs/${item.id}`" class="kumo-action kumo-ghost -mr-2" :aria-label="'Lihat ' + item.name">
                <PhEye class="size-4" aria-hidden="true" /> Lihat
              </router-link>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="@[700px]/dashboard:hidden">
        <router-link v-for="item in alertList" :key="item.id" :to="`/programs/${item.id}`"
          class="block border-t border-neutral-200 px-4 py-3 text-sm wrap-anywhere hover:bg-neutral-50 dark:border-slate-700 dark:hover:bg-slate-800">
          <p class="flex items-center justify-between gap-3 text-neutral-900 dark:text-slate-100">
            {{ item.name }} <PhCaretRight class="size-4 shrink-0 text-neutral-500" aria-hidden="true" />
          </p>
          <p class="dashboard-caption flex flex-wrap justify-between gap-x-2 gap-y-1">
            <span v-if="item.supplier">{{ item.supplier }}</span>
            <span class="tabular-nums">{{ item.date }}</span>
          </p>
          <p class="mt-2 text-ui text-neutral-700 dark:text-slate-300">
            Dokumen yang kurang · {{ item.missingDoc }}
          </p>
        </router-link>
      </div>
    </template>
  </section>
</template>

<script setup>
import { PhArrowRight, PhCaretRight, PhEye } from '@phosphor-icons/vue';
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
