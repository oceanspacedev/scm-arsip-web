<script setup>
import { computed, ref, shallowRef, useId, watch, watchEffect } from 'vue';
import { getLocalTimeZone, today } from '@internationalized/date';
import { PhCalendarBlank, PhCaretDown, PhCaretLeft, PhCaretRight } from '@phosphor-icons/vue';
import {
  CalendarCell, CalendarCellTrigger, CalendarGrid, CalendarGridBody, CalendarGridHead,
  CalendarGridRow, CalendarHeadCell, CalendarNext, CalendarPrev, CalendarRoot,
  PopoverAnchor, PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger,
} from 'reka-ui';
import KumoSelect from './KumoSelect.vue';
import { displayDate, readDate } from '../../utils/calendarDate';

const props = defineProps({ label: { type: String, required: true }, min: String, required: Boolean });
const model = defineModel(String);
const id = useId();
const input = ref(null);
const open = ref(false);
const text = ref('');
const current = shallowRef(today(getLocalTimeZone()));
const page = shallowRef(current.value);
const minimum = computed(() => readDate(props.min));
const selected = computed(() => readDate(text.value));
const beforeMin = date => minimum.value && date.compare(minimum.value) < 0;

watch(model, value => {
  if (!value || value !== selected.value?.toString()) text.value = displayDate(readDate(value));
}, { immediate: true });

// Validasi bawaan formulir juga berlaku untuk tanggal yang diketik.
watchEffect(() => {
  const date = selected.value;
  let error = '';
  if (text.value && !date) error = 'Masukkan tanggal yang valid dengan format DD/MM/YYYY.';
  else if (date && beforeMin(date)) error = 'Pilih tanggal mulai ' + displayDate(minimum.value) + ' atau sesudahnya.';
  input.value?.setCustomValidity(error);
});

function updateText(value) {
  text.value = value;
  if (selected.value || !value) model.value = selected.value?.toString() ?? '';
}

function choose(date) {
  updateText(displayDate(date));
  open.value = false;
}

watch(open, visible => {
  if (!visible) return;
  current.value = today(getLocalTimeZone());
  const start = selected.value ?? current.value;
  page.value = beforeMin(start) ? minimum.value : start;
});

const monthName = new Intl.DateTimeFormat('id-ID', { month: 'long' });
const months = computed(() => Array.from({ length: 12 }, (_, index) => ({
  value: index + 1,
  label: monthName.format(new Date(2000, index, 1)),
  disabled: page.value.year === minimum.value?.year && index + 1 < minimum.value.month,
})));
const years = computed(() => {
  const first = Math.max(minimum.value?.year ?? 1, page.value.year - 75);
  const last = Math.min(9999, page.value.year + 25);
  return Array.from({ length: last - first + 1 }, (_, i) => ({ value: first + i, label: String(first + i) }));
});
function jump(fields) {
  const next = page.value.set(fields);
  page.value = beforeMin(next) ? minimum.value : next;
}
</script>

<template>
  <div class="grid min-w-0 gap-1.5">
    <label :for="id" class="text-ui font-medium text-slate-700 dark:text-slate-200">
      <span>{{ label }} <b v-if="required" class="text-red-500">*</b></span>
    </label>
    <PopoverRoot v-model:open="open">
      <PopoverAnchor class="data-control relative flex h-11 items-center px-0 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15 sm:h-10"
        :class="{ 'border-blue-500 ring-2 ring-blue-500/15': open }">
        <input :id="id" ref="input" :value="text" :required="required" type="text" inputmode="numeric"
          placeholder="DD/MM/YYYY" autocomplete="off" class="calendar-input h-full min-w-0 flex-1 bg-transparent pl-3 text-base tabular-nums outline-none placeholder:text-neutral-500 sm:text-sm dark:placeholder:text-slate-400"
          @input="updateText($event.target.value)" @blur="selected && (text = displayDate(selected))"
          @keydown.down.prevent="open = true" />
        <PopoverTrigger :aria-label="'Pilih tanggal untuk ' + label"
          class="mr-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-neutral-600 hover:bg-neutral-100 focus-visible:outline-2 dark:text-slate-300 dark:hover:bg-slate-700">
          <PhCalendarBlank class="size-[18px]" aria-hidden="true" />
        </PopoverTrigger>
      </PopoverAnchor>
      <PopoverPortal>
        <PopoverContent :aria-label="label" align="start" :side-offset="6" :collision-padding="8"
          class="dropdown-panel max-h-[var(--reka-popover-content-available-height)] w-[min(19rem,calc(100vw-1rem))] overflow-y-auto overscroll-contain rounded-xl outline-none"
          @open-auto-focus.prevent @keydown.esc.stop.prevent="open = false">
          <CalendarRoot v-slot="{ grid, weekDays }" v-model:placeholder="page" :model-value="selected && !beforeMin(selected) ? selected : null"
            :calendar-label="label" :min-value="minimum" initial-focus prevent-deselect locale="id-ID"
            :week-starts-on="0" weekday-format="short" class="p-3" @update:model-value="choose">
            <div class="mb-2 flex items-center justify-between gap-1">
              <CalendarPrev class="calendar-control size-8" aria-label="Bulan sebelumnya">
                <PhCaretLeft class="size-4" aria-hidden="true" />
              </CalendarPrev>
              <div class="flex items-center">
                <KumoSelect inline label="Bulan" class="calendar-control px-2" :options="months"
                  :model-value="page.month" @update:model-value="jump({ month: $event })">
                  {{ months[page.month - 1].label }} <PhCaretDown aria-hidden="true" class="size-3" />
                </KumoSelect>
                <KumoSelect inline label="Tahun" class="calendar-control px-2" :options="years"
                  :model-value="page.year" @update:model-value="jump({ year: $event })">
                  {{ page.year }} <PhCaretDown aria-hidden="true" class="size-3" />
                </KumoSelect>
              </div>
              <CalendarNext class="calendar-control size-8" aria-label="Bulan berikutnya">
                <PhCaretRight class="size-4" aria-hidden="true" />
              </CalendarNext>
            </div>
            <CalendarGrid v-for="month in grid" :key="month.value.toString()" class="w-full table-fixed text-center">
              <CalendarGridHead>
                <CalendarGridRow>
                  <CalendarHeadCell v-for="day in weekDays" :key="day" class="h-8 text-xs font-medium text-neutral-500 dark:text-slate-400">{{ day }}</CalendarHeadCell>
                </CalendarGridRow>
              </CalendarGridHead>
              <CalendarGridBody>
                <CalendarGridRow v-for="week in month.rows" :key="week[0].toString()">
                  <CalendarCell v-for="day in week" :key="day.toString()" :date="day" class="py-0.5">
                    <CalendarCellTrigger :day="day" :month="month.value"
                      class="calendar-control mx-auto h-8 w-full max-w-8 tabular-nums" />
                  </CalendarCell>
                </CalendarGridRow>
              </CalendarGridBody>
            </CalendarGrid>
          </CalendarRoot>
          <div class="flex items-center justify-between border-t border-neutral-200 px-3 py-2 dark:border-slate-700">
            <button type="button" class="calendar-control px-2 text-neutral-600 dark:text-slate-300"
              :disabled="!text" @click="choose(null)">Hapus</button>
            <button type="button" class="calendar-control px-2 text-blue-700 dark:text-blue-300"
              :disabled="beforeMin(current)" @click="choose(current)">Hari ini</button>
          </div>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>
  </div>
</template>

<style scoped>
@reference "../../../css/app.css";
.calendar-control {
  @apply flex h-8 cursor-pointer items-center justify-center rounded-lg text-ui font-medium hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:pointer-events-none disabled:opacity-40 dark:hover:bg-slate-800;
}
.calendar-control[data-outside-view] {
  @apply text-neutral-400 dark:text-slate-500;
}
.calendar-control[data-today] {
  @apply ring-1 ring-blue-500 ring-inset;
}
.calendar-control[data-selected] {
  @apply bg-blue-600 text-white;
}
.calendar-control[data-disabled] {
  @apply cursor-not-allowed opacity-35 hover:bg-transparent;
}
</style>
