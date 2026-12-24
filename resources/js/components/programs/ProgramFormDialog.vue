<template>
  <Dialog
    :open="open"
    :title="editing ? 'Edit Program SCM' : 'Tambah Program SCM'"
    max-width="max-w-3xl"
    :close-on-backdrop="false"
    @update:open="close"
  >
    <form :id="formId" ref="programForm" class="program-form scroll-mt-5 space-y-5" @submit.prevent="submitStep">
      <div v-if="twoSteps" class="flex items-center justify-between gap-2 text-xs">
        <ol class="flex items-center gap-2 sm:gap-3" aria-label="Tahap pengisian">
          <li :aria-current="step === 1 ? 'step' : undefined">
            <span>1</span> Data program
          </li>
          <li aria-hidden="true" class="h-px w-4 bg-slate-300 sm:w-10 dark:bg-slate-600"></li>
          <li :aria-current="step === 2 ? 'step' : undefined">
            <span>2</span> Invoice &amp; pajak
          </li>
        </ol>
        <p class="hidden text-slate-500 sm:block dark:text-slate-400"><b>*</b> Wajib diisi</p>
      </div>

      <fieldset v-if="step === 1" class="space-y-5" aria-label="Data program">
        <div class="fields">
          <label>
            <span>Nama program <b>*</b></span>
            <input ref="firstField" v-model="form.program_name" required pattern=".*\S.*" placeholder="Contoh: Promosi akhir tahun" />
          </label>
          <div>
            <label>
              <span>Kategori program <b>*</b></span>
              <select v-model="form.category" required>
                <option v-for="cat in masterCategories" :key="cat">{{ cat }}</option>
                <option value="__custom__">Kategori lain…</option>
              </select>
            </label>
            <input v-if="form.category === '__custom__'" v-model="customCategory" required pattern=".*\S.*"
              aria-label="Kategori baru" placeholder="Ketik kategori baru" class="mt-2" />
          </div>
          <div>
            <label>
              <span>Nama perusahaan</span>
              <select v-model="form.company_name">
                <option v-for="company in masterCompanies" :key="company">{{ company }}</option>
                <option value="__custom__">Perusahaan lain…</option>
              </select>
            </label>
            <input v-if="form.company_name === '__custom__'" v-model="customCompany" required pattern=".*\S.*"
              aria-label="Perusahaan baru" placeholder="Ketik nama perusahaan" class="mt-2" />
          </div>
          <div>
            <label>
              <span>Brand</span>
              <select v-model="form.brand">
                <option v-for="brand in masterBrands" :key="brand">{{ brand }}</option>
                <option value="__custom__">Brand lain…</option>
              </select>
            </label>
            <input v-if="form.brand === '__custom__'" v-model="customBrand" required pattern=".*\S.*"
              aria-label="Brand baru" placeholder="Ketik nama brand" class="mt-2" />
          </div>
          <div>
            <label>
              <span>Nama supplier <b v-if="supplierRequired">*</b></span>
              <select v-model="form.supplier" :required="supplierRequired" @change="onSupplierChange">
                <option value="" disabled>Pilih supplier</option>
                <option v-for="s in masterSuppliers" :key="s.name" :value="s.name">{{ s.name }}</option>
                <option value="__custom__">Supplier lain…</option>
              </select>
            </label>
            <input v-if="form.supplier === '__custom__'" v-model="customSupplier" required pattern=".*\S.*"
              aria-label="Supplier baru" placeholder="Ketik nama supplier" class="mt-2" />
          </div>
          <label>
            <span>NPWP supplier</span>
            <input v-model="form.npwp" placeholder="Terisi otomatis jika tersedia" />
          </label>
        </div>

        <section class="border-t border-slate-200 pt-4 dark:border-slate-700">
          <h4 class="mb-3 text-sm font-semibold">{{ editing ? 'Pengiriman' : 'Pengiriman dan periode' }} <span class="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">Opsional</span></h4>
          <div :class="['fields', { 'delivery-fields': !editing }]">
            <div :class="{ 'sm:col-span-2 md:col-span-1': !editing }">
              <label>
                <span>Kode gudang</span>
                <select v-model="form.kode_gudang">
                  <option value="">Pilih gudang</option>
                  <option v-for="w in masterWarehouses" :key="w.code" :value="w.code">{{ w.code }}{{ w.name ? ' – ' + w.name : '' }}</option>
                  <option value="__custom__">Gudang lain…</option>
                </select>
              </label>
              <input v-if="form.kode_gudang === '__custom__'" v-model="customWarehouse" class="mt-2"
                aria-label="Kode gudang baru" placeholder="Contoh: GDG-JKT-03" />
            </div>
            <label>
              <span>No. PO / SJ</span>
              <input v-model="form.po_sj_number" placeholder="PO/2026/1016" />
            </label>
            <label v-if="!editing">
              <span>No. Memo / DO</span>
              <input v-model="form.mou_number" placeholder="DO/SCM/2026/088" />
            </label>
          </div>
          <div v-if="!editing" class="fields mt-3.5">
            <label>
              <span>Periode mulai</span>
              <input v-model="form.start_date" type="date" />
            </label>
            <label>
              <span>Periode selesai</span>
              <input v-model="form.end_date" type="date" :min="form.start_date || undefined" />
            </label>
          </div>
        </section>
      </fieldset>

      <fieldset v-else class="space-y-5" aria-label="Invoice dan pajak" :disabled="saving">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-sm font-medium">Status Payment</span>
          <PaymentStatusBadge :status="form.payment_status" :options="paymentOptions" editable
            @change="form.payment_status = $event" />
        </div>
        <div class="fields invoice-fields">
          <label class="sm:col-span-2" :class="{ 'md:col-span-1': !editing }">
            <span>No. invoice <b v-if="!editing">*</b></span>
            <input ref="firstField" v-model="form.invoice_number" :required="!editing" pattern=".*\S.*" placeholder="INV/SCM/2026/1042" />
          </label>
          <label>
            <span>Tanggal invoice <b v-if="!editing">*</b></span>
            <input v-model="form.program_date" type="date" :required="!editing" />
          </label>
          <label v-if="!editing">
            <span>Jatuh tempo</span>
            <input v-model="form.due_date" type="date" />
          </label>
          <label class="sm:col-span-2 md:col-span-1">
            <span>Nilai DPP (Rp) <b>*</b></span>
            <input v-model.number="form.dpp" type="number" inputmode="numeric" :min="editing ? undefined : 0" :step="editing ? 'any' : 1" @input="recalculatePpn(); recalculatePph()" required placeholder="0" />
          </label>
          <label>
            <span>Tarif PPN <b>*</b></span>
            <select v-model="form.ppn_rate" required @change="recalculatePpn">
              <option v-if="editing" value="manual">Nominal manual</option>
              <option value="0.11">11% (Standar)</option>
              <option value="0.12">12%</option>
              <option value="0">0% (Non-PPN)</option>
            </select>
          </label>
          <label>
            <span>Jenis PPh</span>
            <select v-model="form.pph_type" @change="recalculatePph">
              <option v-for="opt in PPH_OPTIONS" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
            </select>
          </label>
        </div>

        <div v-if="editing" class="fields">
          <label>
            <span>Nilai PPN (Rp)</span>
            <input v-model.number="form.ppn" type="number" step="any" required @input="form.ppn_rate = 'manual'" />
          </label>
          <label>
            <span>Nilai PPh (Rp)</span>
            <input v-model.number="form.pph" type="number" step="any" required />
          </label>
        </div>

        <dl class="grid gap-2 rounded-lg bg-slate-50 p-4 text-xs sm:grid-cols-2 sm:gap-4 md:grid-cols-4 dark:bg-slate-800" aria-label="Ringkasan invoice" aria-live="polite">
          <div><dt>DPP</dt><dd>{{ formatRupiah(form.dpp || 0) }}</dd></div>
          <div><dt>PPN <span v-if="form.ppn_rate !== 'manual'">({{ Math.round(form.ppn_rate * 100) }}%)</span></dt><dd>{{ formatRupiah(calculatedPpn) }}</dd></div>
          <div><dt>PPh</dt><dd>{{ formatRupiah(calculatedPph) }}</dd></div>
          <div class="text-blue-700 dark:text-blue-300"><dt>Total invoice</dt><dd>{{ formatRupiah(calculatedTotal) }}</dd></div>
        </dl>

        <div class="fields">
          <label>
            <span>No. faktur pajak</span>
            <input v-model="form.tax_invoice_number" placeholder="010.000-26.00000001" />
          </label>
          <label>
            <span>Tanggal faktur pajak</span>
            <input v-model="form.tax_invoice_date" type="date" />
          </label>
          <label class="sm:col-span-2">
            <span>Catatan pemeriksaan pajak</span>
            <textarea v-model="form.tax_notes" rows="2" placeholder="Tambahkan catatan jika diperlukan"></textarea>
          </label>
        </div>
        <label class="flex w-fit cursor-pointer items-center gap-2 text-sm">
          <input v-model="form.is_verified" type="checkbox" class="size-4 accent-blue-600" />
          Sudah diverifikasi tim pajak
        </label>
      </fieldset>
    </form>

    <template #footer>
      <button type="button" :disabled="saving" class="h-9 cursor-pointer rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700"
        @click="hasBack ? changeStep(1) : close()">
        {{ hasBack ? 'Kembali' : 'Batal' }}
      </button>
      <button type="submit" :form="formId" :disabled="saving" class="btn-save">
        {{ hasNext ? 'Lanjut' : saving ? 'Menyimpan…' : editing ? 'Simpan perubahan' : 'Simpan program' }}
      </button>
    </template>
  </Dialog>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, useId } from 'vue';
import PaymentStatusBadge from './PaymentStatusBadge.vue';
import { paymentStatusOptions } from '../../utils/paymentStatus';
import Dialog from '../ui/Dialog.vue';
import { useTaxStore, formatRupiah, isNonPpnCategory, PPH_OPTIONS, calculatePphAmount } from '../../store/taxStore';

const props = defineProps({
  program: Object,
  open: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['update:open', 'created']);

const store = useTaxStore();

const formId = useId();
const editing = computed(() => !!props.program);
const supplierRequired = computed(() => !editing.value || !!props.program.supplier);
const purchase = computed(() => !editing.value || store.canEditPurchase.value);
const finance = computed(() => !editing.value || store.canEditFinance.value);
const twoSteps = computed(() => purchase.value && finance.value);
const hasNext = computed(() => twoSteps.value && step.value === 1);
const hasBack = computed(() => twoSteps.value && step.value === 2);

// Data arsip lama mungkin menggunakan nilai yang tidak lagi terdaftar di master.
function withCurrent(items, current, key) {
  if (!current || items.some(item => (key ? item[key] : item) === current)) return items;
  return [key ? { [key]: current } : current, ...items];
}
const masterCategories = computed(() => withCurrent(store.masterCategories.value, props.program?.category));
const masterBrands = computed(() => withCurrent(store.masterBrands.value, props.program?.brand));
const masterCompanies = computed(() => withCurrent(store.masterCompanies.value, props.program?.company_name));
const masterWarehouses = computed(() => withCurrent(store.masterWarehouses.value, props.program?.kode_gudang, 'code'));
const masterSuppliers = computed(() => withCurrent(store.masterSuppliers.value, props.program?.supplier, 'name'));
const paymentOptions = computed(() => paymentStatusOptions(store.masterPaymentStatuses.value, form.payment_status));

const customCategory = ref('');
const customBrand = ref('');
const customCompany = ref('');
const customWarehouse = ref('');
const customSupplier = ref('');

const step = ref(1);
const saving = ref(false);
const programForm = ref(null);
const firstField = ref(null);

function close() {
  if (!saving.value) emit('update:open', false);
}

async function changeStep(next) {
  step.value = next;
  await nextTick();
  programForm.value?.scrollIntoView({ block: 'start' });
  firstField.value?.focus({ preventScroll: true });
}

async function submitStep() {
  if (saving.value) return;
  if (hasNext.value) return changeStep(2);

  saving.value = true;
  try {
    await handleSubmit();
  } finally {
    saving.value = false;
  }
}

function onSupplierChange() {
  const match = masterSuppliers.value.find(s => s.name === form.supplier);
  form.npwp = match?.npwp || '';
}

async function syncDefaults() {
  await store.fetchMasterData();

  if (masterCategories.value.length > 0 && form.category !== '__custom__' && !masterCategories.value.includes(form.category)) {
    form.category = masterCategories.value[0];
  }
  if (masterBrands.value.length > 0 && form.brand !== '__custom__' && !masterBrands.value.includes(form.brand)) {
    form.brand = masterBrands.value[0];
  }
  if (masterCompanies.value.length > 0 && form.company_name !== '__custom__' && !masterCompanies.value.includes(form.company_name)) {
    form.company_name = masterCompanies.value[0];
  }
}

const form = reactive({
  program_name: '',
  category: 'Promosi',
  brand: '',
  company_name: 'PT SCM Nusantara',
  kode_gudang: '',
  po_sj_number: '',
  supplier: '',
  npwp: '',
  mou_number: '',
  start_date: '',
  end_date: '',
  invoice_number: '',
  program_date: new Date().toISOString().split('T')[0],
  due_date: '',
  payment_status: 'WAITING PAYMENT',
  ppn: 0,
  pph: 0,
  dpp: '',
  ppn_rate: '0.11',
  pph_type: 'NON_PPH',
  tax_invoice_number: '',
  tax_invoice_date: '',
  tax_notes: '',
  is_verified: false,
});

function resetCustomFields() {
  customCategory.value = '';
  customBrand.value = '';
  customCompany.value = '';
  customWarehouse.value = '';
  customSupplier.value = '';
}

function loadProgram(program) {
  resetCustomFields();
  const dpp = Number(program.dpp) || 0;
  const ppn = Number(program.ppn) || 0;
  const rate = ['0', '0.11', '0.12'].find(value => Math.round(dpp * Number(value)) === ppn);
  Object.assign(form, {
    program_name: program.program_name,
    category: program.category,
    company_name: program.company_name,
    supplier: program.supplier,
    brand: program.brand,
    npwp: program.npwp,
    kode_gudang: program.kode_gudang,
    po_sj_number: program.po_sj_number,
    invoice_number: program.invoice_number,
    program_date: program.program_date,
    payment_status: program.payment_status,
    dpp, ppn, ppn_rate: rate || 'manual',
    pph: Number(program.pph) || 0,
    pph_type: program.pph_type || 'NON_PPH',
    tax_invoice_number: program.faktur_number,
    tax_invoice_date: program.faktur_date,
    tax_notes: program.tax_notes,
    is_verified: program.is_verified,
  });
}

watch(() => props.open, (isOpen) => {
  if (!isOpen) return;
  if (editing.value) {
    loadProgram(props.program);
    store.fetchMasterData();
  } else {
    syncDefaults();
  }
  changeStep(purchase.value ? 1 : 2);
}, { immediate: true });

function recalculatePpn() {
  if (form.ppn_rate !== 'manual') form.ppn = Math.round(Number(form.dpp) * Number(form.ppn_rate));
}

function recalculatePph() {
  form.pph = calculatePphAmount(form.dpp, form.pph_type);
}

// Auto-switch PPN rate based on Category & Program Name:
// Price Protection, Bonus, Rebate -> 0% (Non-PPN)
// Marketing Service Fee, Branding, Purchase Order -> 11%
watch(() => [form.category, customCategory.value, form.program_name], ([cat, customCat, progName]) => {
  if (editing.value) return;
  const effectiveCat = cat === '__custom__' ? customCat : cat;
  if (isNonPpnCategory(effectiveCat, progName)) {
    form.ppn_rate = '0';
  } else if (
    effectiveCat === 'Marketing Service Fee' ||
    effectiveCat === 'Branding' ||
    effectiveCat === 'Purchase Order' ||
    (form.ppn_rate === '0' && !isNonPpnCategory(effectiveCat, progName))
  ) {
    form.ppn_rate = '0.11';
  }
});

// Automatic calculation of PPN from DPP
const calculatedPpn = computed(() => {
  if (editing.value) return Number(form.ppn) || 0;
  const dpp = Number(form.dpp) || 0;
  const rate = Number(form.ppn_rate) || 0;
  return Math.round(dpp * rate);
});

// Automatic calculation of Total from DPP + PPN
const calculatedTotal = computed(() => {
  const dpp = Number(form.dpp) || 0;
  return dpp + calculatedPpn.value;
});

// Automatic calculation of PPh from DPP
const calculatedPph = computed(() => editing.value ? Number(form.pph) || 0 : calculatePphAmount(form.dpp, form.pph_type));

async function handleSubmit() {
  const finalCategory = form.category === '__custom__' ? customCategory.value.trim() : form.category;
  const finalBrand = form.brand === '__custom__' ? customBrand.value.trim() : form.brand;
  const finalCompany = form.company_name === '__custom__' ? customCompany.value.trim() : form.company_name;
  const finalWarehouse = form.kode_gudang === '__custom__' ? customWarehouse.value.trim() : form.kode_gudang;
  const finalSupplier = form.supplier === '__custom__' ? customSupplier.value.trim() : form.supplier;

  if ((purchase.value && (!form.program_name || (supplierRequired.value && !finalSupplier))) || (!editing.value && !form.invoice_number)) {
    store.notify('Mohon lengkapi data yang bertanda bintang (*)', 'warning');
    return;
  }

  if (editing.value) {
    const payload = {};
    if (purchase.value) {
      Object.assign(payload, {
        program_name: form.program_name, category: finalCategory, brand: finalBrand,
        company_name: finalCompany, kode_gudang: finalWarehouse, po_sj_number: form.po_sj_number,
        supplier: finalSupplier, npwp: form.npwp,
      });
    }
    if (finance.value) {
      Object.assign(payload, {
        invoice_number: form.invoice_number, program_date: form.program_date,
        payment_status: form.payment_status, dpp: form.dpp, ppn: form.ppn,
        pph_type: form.pph_type, pph: form.pph, faktur_number: form.tax_invoice_number,
        faktur_date: form.tax_invoice_date, tax_notes: form.tax_notes, is_verified: form.is_verified,
      });
    }
    const changes = Object.fromEntries(
      Object.entries(payload).filter(([key, value]) => value !== props.program[key])
    );
    if (!Object.keys(changes).length) return emit('update:open', false);
    const result = await store.updateProgram(props.program.id, changes);
    if (result?.success) emit('update:open', false);
    return;
  }

  // Auto-save newly typed custom items to Master Data in background
  if (form.brand === '__custom__' && finalBrand && !masterBrands.value.includes(finalBrand)) {
    store.addMasterItem('brands', finalBrand);
  }
  if (form.category === '__custom__' && finalCategory && !masterCategories.value.includes(finalCategory)) {
    store.addMasterItem('categories', finalCategory);
  }
  if (form.company_name === '__custom__' && finalCompany && !masterCompanies.value.includes(finalCompany)) {
    store.addMasterItem('companies', finalCompany);
  }
  if (form.supplier === '__custom__' && finalSupplier && !masterSuppliers.value.some(s => s.name === finalSupplier)) {
    store.addMasterItem('suppliers', { name: finalSupplier, npwp: form.npwp || '' });
  }

  const created = await store.addProgram({
    payment_status: form.payment_status,
    program_name: form.program_name,
    category: finalCategory || 'Promosi',
    brand: finalBrand || masterBrands.value[0] || 'SCM',
    company_name: finalCompany || 'PT SCM Nusantara',
    kode_gudang: finalWarehouse,
    po_sj_number: form.po_sj_number,
    supplier: finalSupplier,
    npwp: form.npwp,
    mou_number: form.mou_number,
    start_date: form.start_date,
    end_date: form.end_date,
    invoice_number: form.invoice_number,
    program_date: form.program_date,
    due_date: form.due_date,
    dpp: Number(form.dpp) || 0,
    ppn: calculatedPpn.value,
    total_invoice: calculatedTotal.value,
    pph_type: form.pph_type,
    pph: calculatedPph.value,
    tax_invoice_number: form.tax_invoice_number,
    tax_invoice_date: form.tax_invoice_date,
    tax_notes: form.tax_notes,
    is_verified: form.is_verified,
    documents: []
  });

  // Ditolak server (mis. data sudah terdaftar): biarkan form terbuka agar bisa diperbaiki
  if (!created) return;

  // Reset form to defaults
  form.program_name = '';
  form.category = masterCategories.value[0] || 'Promosi';
  form.brand = masterBrands.value[0] || '';
  form.company_name = masterCompanies.value[0] || 'PT SCM Nusantara';
  form.kode_gudang = '';
  form.po_sj_number = '';
  form.supplier = '';
  form.npwp = '';
  form.mou_number = '';
  form.start_date = '';
  form.end_date = '';
  form.invoice_number = '';
  form.program_date = new Date().toISOString().split('T')[0];
  form.due_date = '';
  form.payment_status = 'WAITING PAYMENT';
  form.dpp = '';
  form.ppn_rate = '0.11';
  form.pph_type = 'NON_PPH';
  form.tax_invoice_number = '';
  form.tax_invoice_date = '';
  form.tax_notes = '';
  form.is_verified = false;

  resetCustomFields();

  emit('update:open', false);
  emit('created', created);
}
</script>

<style scoped>
@reference "../../../css/app.css";

.program-form {
  @apply text-slate-800 dark:text-slate-100;
}
li {
  @apply flex items-center gap-1.5 font-medium text-slate-500 dark:text-slate-400;
}
li span {
  @apply grid size-6 shrink-0 place-items-center rounded-full bg-slate-100 dark:bg-slate-800;
}
li[aria-current] {
  @apply text-blue-700 dark:text-blue-300;
}
li[aria-current] span {
  @apply bg-blue-600 text-white;
}
b {
  @apply text-red-500;
}
.fields {
  @apply grid grid-cols-1 items-start gap-x-5 gap-y-3.5 sm:grid-cols-2;
}
.fields.invoice-fields {
  @apply md:grid-cols-3;
}
.fields.delivery-fields {
  @apply md:grid-cols-[1.4fr_1fr_1fr];
}
.fields label {
  @apply grid min-w-0 gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200;
}
.fields :is(input, select, textarea) {
  @apply min-w-0 w-full rounded-lg border border-slate-300 bg-white px-3 text-base font-normal text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none sm:text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:scheme-dark;
}
.fields :is(input, select) {
  @apply h-11 sm:h-10;
}
.fields select {
  @apply cursor-pointer truncate;
}
textarea {
  @apply resize-y py-2;
}
dl div {
  @apply flex justify-between gap-2 sm:block;
}
dd {
  @apply break-all text-sm font-semibold tabular-nums sm:mt-1;
}
</style>
