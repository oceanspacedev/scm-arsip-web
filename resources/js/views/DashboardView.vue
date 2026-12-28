<template>
  <div class="@container/dashboard space-y-4">
    <header class="flex flex-wrap items-center justify-between gap-4 pb-2">
      <div>
        <h1 class="page-title">Dashboard Program SCM</h1>
        <p>{{ demo ? 'Simulasi dengan data contoh. Arsip asli tidak berubah.' : 'Ringkasan invoice, pajak, dan kelengkapan dokumen' }}</p>
      </div>
      <div class="flex w-full flex-wrap items-center gap-2 @[400px]/dashboard:w-auto">
        <div role="group" aria-label="Sumber data" class="dashboard-switch grow">
          <button v-for="source in sources" :key="source.label" type="button"
            :aria-pressed="demo === source.demo" @click="setDemo(source.demo)">
            {{ source.label }}
          </button>
        </div>
        <KumoSelect v-model="selectedYear" label="Tahun pajak" :options="yearOptions" class="h-9 grow text-ui" />
      </div>
    </header>

    <DashboardMetricCards :metrics="metrics" />

    <div class="grid min-w-0 grid-cols-1 gap-4 @[850px]/dashboard:grid-cols-[minmax(0,1.55fr)_minmax(336px,1fr)]">
      <MonthlyTaxChart :programs="programs" :year="selectedYear" :class="{ '@[850px]/dashboard:row-span-2': shortList }" />
      <TopSuppliersChart :suppliers="suppliers" />

      <section v-if="metrics.totalPrograms" class="dashboard-panel @container"
        :class="{ '@[850px]/dashboard:col-span-2': !shortList }">
        <div class="grid items-center gap-3 @[700px]:grid-cols-[auto_1fr]">
          <h2 class="dashboard-heading">Kelengkapan dokumen</h2>
          <div ref="progress" aria-hidden="true" class="progress flex h-2 gap-0.5 overflow-hidden rounded-full @[700px]:order-last @[700px]:col-span-2"
            :class="{ waiting: !progressVisible }">
            <div v-for="item in statuses.filter(s => s.count)" :key="item.name" :class="item.color" :style="{ flex: item.count }"></div>
          </div>
          <ul class="flex flex-col gap-x-5 gap-y-2 text-ui text-neutral-600 @[700px]:flex-row @[700px]:justify-end dark:text-slate-300">
            <li v-for="item in statuses" :key="item.name" class="flex items-center gap-2">
              <span :class="item.color" class="size-2 rounded-full"></span>
              {{ item.name }} <strong class="ml-auto font-semibold text-neutral-900 tabular-nums dark:text-white">{{ item.count }}</strong>
            </li>
          </ul>
        </div>
      </section>
    </div>

    <IncompleteAlertSection v-if="!demo && metrics.totalPrograms" />
  </div>
</template>

<script setup>
import KumoSelect from '@/components/ui/KumoSelect.vue';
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
const yearOptions = computed(() => [
  ...years.value.map(year => ({ value: year, label: 'Tahun pajak ' + year })),
  { value: 'all', label: 'Semua tahun' },
]);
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

<style>
@reference "../../css/app.css";

@layer components {
  .dashboard-panel {
    @apply min-w-0 rounded-xl border border-neutral-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900;
  }

  .dashboard-heading {
    @apply text-base font-semibold tracking-tight text-neutral-900 dark:text-slate-100;
  }

  .dashboard-caption {
    @apply mt-1 text-xs text-neutral-600 dark:text-slate-400;
  }

  .dashboard-switch {
    @apply inline-flex min-h-9 items-stretch gap-0.5 rounded-lg bg-neutral-100 p-1 text-ui font-medium text-neutral-600 dark:bg-slate-800 dark:text-slate-300;
  }

  .dashboard-switch > button {
    @apply inline-flex grow cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-1 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:hover:text-white;
  }

  .dashboard-switch > button[aria-pressed="true"] {
    @apply bg-white text-neutral-950 shadow-sm ring-1 ring-black/5 dark:bg-slate-700 dark:text-white dark:ring-white/10;
  }
}
</style>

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
