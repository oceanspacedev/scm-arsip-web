<template>
  <div class="@container/dashboard space-y-4">
    <header class="flex flex-wrap items-center justify-between gap-3 pb-1">
      <div>
        <h1 class="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Dashboard Program SCM</h1>
        <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {{ demo ? 'Simulasi dengan data contoh. Arsip asli tidak berubah.' : 'Ringkasan invoice, pajak, dan kelengkapan dokumen' }}
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
        <div role="group" aria-label="Sumber data" class="flex rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          <button v-for="source in sources" :key="source.label" type="button"
            class="cursor-pointer rounded-md px-3 py-1.5 hover:bg-slate-50 aria-pressed:bg-blue-600 aria-pressed:text-white dark:hover:bg-slate-800 dark:aria-pressed:bg-blue-600"
            :aria-pressed="demo === source.demo" @click="setDemo(source.demo)">
            {{ source.label }}
          </button>
        </div>
        <select v-model="selectedYear" aria-label="Tahun pajak" class="h-[42px] cursor-pointer rounded-lg border border-slate-200 bg-white px-2 dark:border-slate-700 dark:bg-slate-900">
          <option v-for="year in years" :key="year" :value="year">Tahun pajak {{ year }}</option>
          <option value="all">Semua tahun</option>
        </select>
      </div>
    </header>

    <DashboardMetricCards :metrics="metrics" />

    <div class="grid min-w-0 grid-cols-1 gap-4 @[850px]/dashboard:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]">
      <MonthlyTaxChart :programs="programs" :year="selectedYear" :class="{ '@[850px]/dashboard:row-span-2': shortList }" />
      <TopSuppliersChart :suppliers="suppliers" />

      <section v-if="metrics.totalPrograms" class="@container rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-gray-900"
        :class="{ '@[850px]/dashboard:col-span-2': !shortList }">
        <div class="grid items-center gap-4 @[700px]:grid-cols-[auto_1fr]">
          <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Kelengkapan dokumen</h2>
          <div ref="progress" aria-hidden="true" class="progress flex h-2.5 gap-0.5 overflow-hidden rounded-full @[700px]:order-last @[700px]:col-span-2"
            :class="{ waiting: !progressVisible }">
            <div v-for="item in statuses.filter(s => s.count)" :key="item.name" :class="item.color" :style="{ flex: item.count }"></div>
          </div>
          <ul class="flex flex-col gap-x-5 gap-y-2.5 text-xs text-slate-600 @[700px]:flex-row @[700px]:justify-end dark:text-slate-300">
            <li v-for="item in statuses" :key="item.name" class="flex items-center gap-2">
              <span :class="item.color" class="size-2 rounded-full"></span>
              {{ item.name }} <strong class="ml-auto font-semibold text-slate-900 dark:text-white">{{ item.count }}</strong>
            </li>
          </ul>
        </div>
      </section>
    </div>

    <IncompleteAlertSection v-if="!demo && metrics.totalPrograms" />
  </div>
</template>

<script setup>
import { computed, ref, useTemplateRef } from 'vue';
import { useElementVisibility } from '@vueuse/core';
import { useRoute, useRouter } from 'vue-router';
import DashboardMetricCards from '../components/dashboard/DashboardMetricCards.vue';
import MonthlyTaxChart from '../components/dashboard/MonthlyTaxChart.vue';
import TopSuppliersChart from '../components/dashboard/TopSuppliersChart.vue';
import IncompleteAlertSection from '../components/dashboard/IncompleteAlertSection.vue';
import { getProgramYear, summarizeDashboard, useTaxStore } from '../store/taxStore';
import { examplePrograms, supplierRanking } from '../utils/dashboard';

const store = useTaxStore();
const route = useRoute();
const router = useRouter();
const sources = [{ label: 'Data arsip', demo: false }, { label: 'Data contoh', demo: true }];
const demo = computed(() => route.query.demo === '1');
function setDemo(value) {
  router.replace({ query: { ...route.query, demo: value ? '1' : undefined } });
}

const currentYear = new Date().getFullYear();
const demoYears = [0, 1, 2].map(n => String(currentYear - n));
const demoYear = ref(demoYears[0]);
const selectedYear = computed({
  get: () => demo.value ? demoYear.value : store.selectedFiscalYear.value,
  set: year => {
    if (demo.value) demoYear.value = year;
    else store.setFiscalYear(year);
  },
});
const years = computed(() => {
  if (demo.value) return demoYears;
  const options = new Set(demoYears);
  for (const program of store.programs.value) {
    const year = getProgramYear(program.program_date || program.due_date);
    if (year) options.add(year);
  }
  return [...options].sort().reverse();
});
const programs = computed(() => {
  if (!demo.value) return store.dashboardPrograms.value;
  return demoYear.value === 'all' ? demoYears.flatMap(examplePrograms) : examplePrograms(demoYear.value);
});
const metrics = computed(() => demo.value ? summarizeDashboard(programs.value) : store.summaryMetrics.value);
const suppliers = computed(() => supplierRanking(programs.value).slice(0, 6));
const shortList = computed(() => suppliers.value.length > 0 && suppliers.value.length <= 3);
const progressVisible = useElementVisibility(useTemplateRef('progress'));
const statuses = computed(() => [
  { name: 'Lengkap', count: metrics.value.lengkapCount, color: 'bg-emerald-500' },
  { name: 'Sebagian', count: metrics.value.sebagianCount, color: 'bg-amber-400' },
  { name: 'Belum ada dokumen', count: metrics.value.belumLengkapCount, color: 'bg-rose-400' },
]);
</script>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .progress {
    animation: show-progress 680ms cubic-bezier(.22, .75, .25, 1) 100ms backwards;
  }
  .progress.waiting {
    animation-play-state: paused;
  }
  .progress > div {
    transition: flex-grow 420ms ease-out;
  }
}

@keyframes show-progress {
  from { clip-path: inset(0 100% 0 0 round 1rem); }
  to { clip-path: inset(0 0 0 0 round 1rem); }
}
</style>
