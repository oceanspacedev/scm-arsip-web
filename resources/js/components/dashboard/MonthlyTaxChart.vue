<template>
  <section class="dashboard-panel @container flex flex-col" @keydown.esc="active = null">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="dashboard-heading">Tren bulanan</h2>
        <p class="dashboard-caption">
          {{ period }}<span v-if="hasValues"> · Dalam {{ axis.unit }}</span>
        </p>
      </div>
      <div role="group" aria-label="Nilai yang ditampilkan" class="dashboard-switch w-full @[400px]:w-auto">
        <button v-for="item in series" :key="item.field" type="button"
          :aria-pressed="selected === item" @click="selected = item">
          <span aria-hidden="true" class="size-2 rounded-full" :style="{ backgroundColor: item.color }"></span>
          {{ item.name }}
        </button>
      </div>
    </div>

    <template v-if="hasValues">
      <div ref="plot" class="relative mt-5 min-h-48 flex-1 @[420px]:min-h-56 text-xs text-neutral-600 tabular-nums dark:text-slate-400"
        @pointerleave="active = null" @focusout="active = null">
        <svg class="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" :stop-color="selected.color" stop-opacity=".16" />
              <stop offset="100%" :stop-color="selected.color" stop-opacity=".015" />
            </linearGradient>
          </defs>
          <g v-for="tick in axis.ticks" :key="tick">
            <text :x="left - 10" :y="y(tick) + 4" text-anchor="end" fill="currentColor">
              {{ (tick / axis.divisor).toLocaleString('id-ID') }}
            </text>
            <line :x1="left" :x2="width - right" :y1="y(tick)" :y2="y(tick)" stroke="currentColor"
              :stroke-opacity="tick === 0 ? .3 : .18" :stroke-dasharray="tick === 0 ? 'none' : '3 4'" />
          </g>
          <g class="trend" :class="{ waiting: !visible }">
            <path :d="area" :fill="`url(#${gradientId})`" />
            <path :d="line" fill="none" :stroke="selected.color" stroke-width="2.25" stroke-linejoin="round" />
            <line v-if="active !== null" :x1="x(active)" :x2="x(active)" y1="10" :y2="height - 26"
              :stroke="selected.color" stroke-opacity=".6" stroke-dasharray="4 3" />
            <circle v-if="detail" :cx="x(active)" :cy="points[active].y" r="9" :fill="selected.color" fill-opacity=".18" />
            <circle v-for="(point, index) in points" :key="index" :cx="point.x" :cy="point.y"
              :r="active === index ? 4 : 2.5" :stroke="selected.color" stroke-width="1.75" class="fill-white dark:fill-slate-900" />
          </g>
          <template v-for="(row, index) in data" :key="row.month">
            <text v-if="width >= 410 || (index % 2 === 0 && index < 10) || index === 11"
              :x="x(index)" :y="height - 4" text-anchor="middle" fill="currentColor">{{ row.month }}</text>
          </template>
        </svg>

        <button v-for="(label, i) in monthLabels" :key="i" type="button"
          class="absolute inset-y-0 cursor-crosshair rounded focus-visible:outline-2 focus-visible:outline-blue-500"
          :style="{ left: x(i) - step / 2 + 'px', width: step + 'px' }"
          :aria-label="label"
          @pointerenter="active = i" @focus="active = i" @click="active = i"></button>

        <div v-if="detail" aria-hidden="true"
          class="pointer-events-none absolute top-0 z-10 w-52 max-w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-neutral-600 shadow-lg dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
          :class="active > 5 ? 'left-0' : 'right-0'">
          <p class="mb-2 border-b border-neutral-200 pb-2 text-ui font-medium text-neutral-950 dark:border-slate-700 dark:text-white">
            {{ detail.month }} {{ period }}
          </p>
          <div v-for="item in series" :key="item.field" class="mt-1 flex items-center gap-1.5"
            :class="{ 'font-semibold text-neutral-950 dark:text-white': item === selected }">
            <span class="size-2 shrink-0 rounded-full" :style="{ backgroundColor: item.color }"></span>
            {{ item.name }}
            <span class="ml-auto text-right wrap-anywhere">{{ formatRupiah(detail[item.field]) }}</span>
          </div>
        </div>
      </div>

      <dl class="mt-4 grid gap-y-3 border-t border-neutral-200 pt-3 text-xs @[340px]:grid-cols-2 dark:border-slate-700">
        <div class="pr-3">
          <dt class="text-neutral-600 dark:text-slate-400">Tertinggi · {{ peak.month }}</dt>
          <dd class="mt-1 text-sm font-semibold tabular-nums wrap-anywhere text-neutral-900 dark:text-white">{{ formatRupiah(peak[selected.field]) }}</dd>
        </div>
        <div class="border-neutral-200 @[340px]:border-l @[340px]:pl-5 dark:border-slate-700">
          <dt class="text-neutral-600 dark:text-slate-400">Rata-rata bulan aktif</dt>
          <dd class="mt-1 text-sm font-semibold tabular-nums wrap-anywhere text-neutral-900 dark:text-white">{{ formatRupiah(average) }}</dd>
        </div>
      </dl>
    </template>
    <div v-else class="my-auto py-16 text-center text-sm text-neutral-600 dark:text-slate-400">
      {{ activeMonths.length ? 'Nilai ' + selected.name + ' masih Rp 0.' : 'Belum ada data bulanan untuk periode ini.' }}
    </div>
  </section>
</template>

<script setup>
import { computed, ref, shallowRef, useId, watch } from 'vue';
import { useElementSize, useElementVisibility, usePreferredReducedMotion, useTransition } from '@vueuse/core';
import { formatRupiah } from '../../store/taxStore';
import { chartScale, monthlyTotals } from '../../utils/dashboard';

const props = defineProps({ programs: { type: Array, required: true }, year: String });
const series = [
  { field: 'invoice', name: 'Invoice', color: '#3372ed' },
  { field: 'dpp', name: 'DPP', color: '#0d9488' },
  { field: 'ppn', name: 'PPN', color: '#d97706' },
];
const selected = shallowRef(series[0]);
const active = ref(null);
const plot = ref(null);
const gradientId = useId();
const { width, height } = useElementSize(plot);
const visible = useElementVisibility(plot);
const motion = usePreferredReducedMotion();
const period = computed(() => props.year === 'all' ? 'Semua tahun' : props.year);
const data = computed(() => monthlyTotals(props.programs));
const monthLabels = computed(() => data.value.map(row =>
  `${row.month} ${period.value}, Invoice ${formatRupiah(row.invoice)}, DPP ${formatRupiah(row.dpp)}, PPN ${formatRupiah(row.ppn)}`
));
const detail = computed(() => data.value[active.value]);
const activeMonths = computed(() => data.value.filter(item => item.count));
const values = computed(() => data.value.map(item => item[selected.value.field]));
const hasValues = computed(() => values.value.some(value => value !== 0));
const axis = computed(() => chartScale(values.value));
const peak = computed(() => activeMonths.value.reduce((best, row) =>
  row[selected.value.field] > best[selected.value.field] ? row : best));
const average = computed(() => values.value.reduce((sum, value) => sum + value, 0) / activeMonths.value.length);
watch([data, selected], () => { active.value = null; });

const left = computed(() => Math.max(40, width.value / 24));
const right = computed(() => Math.max(14, width.value / 24));
const step = computed(() => (width.value - left.value - right.value) / 11);
const x = i => left.value + i * step.value;
function fraction(value) {
  const { top, bottom } = axis.value;
  return (top - value) / (top - bottom);
}
const plotY = ratio => 10 + ratio * (height.value - 36);
const y = value => plotY(fraction(value));

// Animasikan posisi relatif agar perubahan skala dan ukuran layar tetap selaras.
const positions = useTransition(() => values.value.map(fraction), {
  duration: 420,
  easing: [0.22, 0.75, 0.25, 1],
  disabled: () => motion.value === 'reduce' || !hasValues.value,
});
const points = computed(() => positions.value.map((ratio, index) => ({ x: x(index), y: plotY(ratio) })));

// Batasi kemiringan di titik balik agar kurva tidak melampaui nilai bulanan.
const line = computed(() => {
  const rows = points.value;
  const slopes = rows.map((p, i) => {
    const prev = p.y - (rows[i - 1]?.y ?? p.y);
    const next = (rows[i + 1]?.y ?? p.y) - p.y;
    return prev * next > 0 ? 2 * prev * next / (prev + next) : 0;
  });
  const third = step.value / 3;
  return rows.map((p, i) => {
    if (!i) return `M ${p.x} ${p.y}`;
    const prev = rows[i - 1];
    return `C ${prev.x + third} ${prev.y + slopes[i - 1] / 3} ${p.x - third} ${p.y - slopes[i] / 3} ${p.x} ${p.y}`;
  }).join(' ');
});
const area = computed(() => `${line.value} L ${x(11)} ${y(0)} L ${x(0)} ${y(0)} Z`);
</script>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .trend {
    animation: draw-trend 950ms cubic-bezier(.32, .4, .26, 1) backwards;
  }
  .trend.waiting {
    animation-play-state: paused;
  }
  .trend path, .trend circle, stop {
    transition: stroke 320ms, stop-color 320ms, r 140ms;
  }
}

@keyframes draw-trend {
  from { clip-path: inset(0 100% 0 0); }
  to { clip-path: inset(0); }
}
</style>
