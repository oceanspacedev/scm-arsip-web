import { reactive, computed, ref } from 'vue';
import { saveDocumentBlob, getDocumentBlob, deleteDocumentBlob } from '../utils/documentDb.js';
import { USER_STORAGE_KEY, apiFetch } from './authSession.js';
import { paymentStatus } from '../utils/paymentStatus.js';

// Shared ppn_rules state - module-level agar bisa diakses dari isNonPpnCategory (exported)
const _sharedPpnRules = reactive({ list: [] });

function _syncSharedPpnRules(ppnRules) {
    _sharedPpnRules.list.splice(0, _sharedPpnRules.list.length, ...(ppnRules || []));
}

// Storage key synced with backend
const STORAGE_KEY = 'scm_taxvault_programs_v2';
// v3: daftar v2 berisi dokumen yang tidak pernah terhapus di server (hapus dulu gagal sebelum request terkirim)
// v4: daftar v3 hanya berisi ID, jadi foto WMS yang dikirim ulang (ID sama) tetap tersembunyi
const DELETED_DOCS_KEY = 'scm_deleted_doc_identifiers_v4';

export function getDeletedDocIdentifiers() {
    try {
        const raw = localStorage.getItem(DELETED_DOCS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

// Dicatat ID dan lokasi berkasnya, bukan nama berkas: nama boleh sama (unggah ulang), dan foto dari WMS
// yang dikirim ulang memakai ID yang sama tapi selalu disimpan sebagai berkas baru.
function deletedDocKey(doc) {
    return `${doc.id}|${doc.file_path || ''}`;
}

export function markDocAsDeleted(doc) {
    if (!doc?.id) return;
    try {
        const list = getDeletedDocIdentifiers();
        const key = deletedDocKey(doc);
        if (!list.includes(key)) {
            list.push(key);
            localStorage.setItem(DELETED_DOCS_KEY, JSON.stringify(list.slice(-300)));
        }
    } catch (e) {
        console.warn('markDocAsDeleted failed:', e);
    }
}

function withoutDeletedDocs(documents) {
    const deletedKeys = getDeletedDocIdentifiers();
    return (documents || []).filter(d => !(d.id && deletedKeys.includes(deletedDocKey(d))));
}

const USERS_LIST_STORAGE_KEY = 'scm_taxvault_users_list_v2';
export const ROLE_PERMISSIONS_STORAGE_KEY = 'scm_taxvault_role_permissions_v2';

export const DEFAULT_ROLE_PERMISSIONS = {
    'Admin SCM': {
        view_dashboard: true,
        view_programs: true,
        view_master_columns: true,
        view_finance_columns: true,
        add_program: true,
        edit_purchase: true,
        edit_finance: true,
        delete_program: true,
        import_program: true,
        export_program: true,
        upload_memo: true,
        upload_invoice: true,
        upload_faktur: true,
        delete_memo: true,
        delete_finance_doc: true,
    },
    'Staff SCM': {
        view_dashboard: true,
        view_programs: true,
        view_master_columns: true,
        view_finance_columns: true,
        add_program: true,
        edit_purchase: true,
        edit_finance: true,
        delete_program: false,
        import_program: true,
        export_program: true,
        upload_memo: true,
        upload_invoice: true,
        upload_faktur: true,
        delete_memo: true,
        delete_finance_doc: true,
    },
    'Staff Gudang': {
        view_dashboard: true,
        view_programs: true,
        view_master_columns: true,
        view_finance_columns: false,
        add_program: false,
        edit_purchase: false,
        edit_finance: false,
        delete_program: false,
        import_program: false,
        export_program: false,
        upload_memo: true,
        upload_invoice: false,
        upload_faktur: false,
        delete_memo: true,
        delete_finance_doc: false,
    },
    'Staff Finance': {
        view_dashboard: true,
        view_programs: true,
        view_master_columns: true,
        view_finance_columns: true,
        add_program: false,
        edit_purchase: false,
        edit_finance: true,
        delete_program: false,
        import_program: false,
        export_program: false,
        upload_memo: false,
        upload_invoice: true,
        upload_faktur: true,
        delete_memo: false,
        delete_finance_doc: true,
    },
};

export function normalizeRoleKey(role) {
    switch (role) {
        case 'Admin SCM': return 'Admin SCM';
        case 'Gudang': case 'Staff Gudang': return 'Staff Gudang';
        case 'Finance': case 'Tim Pajak': case 'Staff Finance': return 'Staff Finance';
        case 'SCM': case 'Staf SCM': case 'Staff SCM': return 'Staff SCM';
        default: return null;
    }
}

// Default Non-PPN categories (hardcoded fallback)
const DEFAULT_NON_PPN_KEYWORDS = ['price protection', 'price_protection', 'priceprotect', 'bonus', 'rebate'];

export function isNonPpnCategory(category, title = '') {
    const catLower = (category || '').toLowerCase().trim();
    if (!catLower) return false;

    // 1. Cek ppn_rules dari reactive state masterData jika tersedia
    const rules = state?.masterData?.ppn_rules || _sharedPpnRules.list;
    if (Array.isArray(rules) && rules.length > 0) {
        return rules.some(c => c.toLowerCase().trim() === catLower);
    }

    // 2. Fallback HANYA jika rules belum tersedia
    const text = `${category || ''} ${title || ''}`.toLowerCase().trim();
    return DEFAULT_NON_PPN_KEYWORDS.some(kw => text.includes(kw));
}

export function getDefaultPpnRate(category, title = '') {
    return isNonPpnCategory(category, title) ? 0 : 0.11;
}

export const DEFAULT_MASTER_DATA = {
    categories: [
        'Marketing Service Fee',
        'Price Protection',
        'Bonus',
        'Branding',
        'Purchase Order',
        'Rebate',
        'Promosi',
        'Cashback',
        'Sewa Display',
        'Listing Fee',
        'Digital Promo',
        'Distribusi',
        'Insentif',
        'Bundling',
        'Sampling',
        'Loyalty',
        'Diskon',
        'Event',
        'Logistik',
        'Kemitraan',
        'Pengadaan',
        'Operasional',
    ],
    brands: [
        'SCM',
        'SCTV',
        'Indosiar',
        'Vidio',
        'Mentari TV',
        'Moji',
        'SinemArt',
        'Rans Entertainment',
    ],
    companies: [
        'PT SCM Nusantara',
        'PT Surya Citra Media Tbk',
        'PT Indonesia Entertainment Group',
        'PT Surya Citra Televisi',
        'PT Indosiar Visual Mandiri',
    ],
    warehouses: [
        { code: 'GDG-JKT-01', name: 'Gudang Utama Jakarta', location: 'Jakarta Barat' },
        { code: 'GDG-JKT-02', name: 'Gudang Transit Ancol', location: 'Jakarta Utara' },
        { code: 'GDG-BDG-01', name: 'Gudang Regional Bandung', location: 'Bandung' },
        { code: 'GDG-SBY-01', name: 'Gudang Regional Surabaya', location: 'Surabaya' },
        { code: 'GDG-SMG-01', name: 'Gudang Semarang', location: 'Semarang' },
    ],
    suppliers: [
        { name: 'PT Unilever Indonesia Tbk', npwp: '01.234.567.8-901.000', phone: '021-52995299' },
        { name: 'PT Indofood CBP Sukses Makmur', npwp: '01.345.678.9-012.000', phone: '021-57958822' },
        { name: 'PT Mayora Indah Tbk', npwp: '01.456.789.0-123.000', phone: '021-5655320' },
        { name: 'PT Nestle Indonesia', npwp: '01.567.890.1-234.000', phone: '021-78836000' },
        { name: 'PT Sumber Alfaria Trijaya Tbk', npwp: '01.678.901.2-345.000', phone: '021-55755960' },
    ],
    payment_statuses: [
        'Waiting Payment',
        'CBD (Cash Before Delivery)',
        'Tempo',
        'Paid (Lunas)',
    ],
    // Daftar kategori yang dikecualikan dari PPN (tarif 0%)
    ppn_rules: [
        'Price Protection',
        'Bonus',
        'Rebate',
    ],
};

const MASTER_DATA_STORAGE_KEY = 'scm_master_data_cache_v1';

// Jangan gunakan cache sesi lama sebagai identitas atau sumber data setelah berganti akun.
for (const key of [USER_STORAGE_KEY, USERS_LIST_STORAGE_KEY, STORAGE_KEY, ROLE_PERMISSIONS_STORAGE_KEY, MASTER_DATA_STORAGE_KEY]) {
    try { localStorage.removeItem(key); } catch {}
}

const state = reactive({
    programs: [],
    users: [],
    currentUser: null,
    rolePermissions: {},
    masterData: structuredClone(DEFAULT_MASTER_DATA),
    isSavingPermissions: false,
    isMobileSidebarOpen: false,
    activeOtp: null,
    searchQuery: '',
    selectedCategory: [],
    selectedBrand: [],
    selectedStatus: [],
    selectedPaymentStatus: [],
    selectedSupplier: [],
    selectedMonth: [],
    selectedProgramYear: [],
    selectedCompany: [],
    sortBy: 'date-desc',
    activeNotification: null,
    isImportModalOpen: false,
    isApprovalModalOpen: false,
    selectedFiscalYear: localStorage.getItem('scm_fiscal_year') || String(new Date().getFullYear()),
    isLoggingOut: false,
});

_syncSharedPpnRules(state.masterData.ppn_rules);

function clearSession() {
    state.currentUser = null;
    state.activeOtp = null;
    state.users = [];
    state.programs = [];
    state.rolePermissions = {};
    state.masterData = structuredClone(DEFAULT_MASTER_DATA);
    _syncSharedPpnRules(state.masterData.ppn_rules);
    state.isImportModalOpen = false;
    state.isApprovalModalOpen = false;
}

if (typeof window !== 'undefined') {
    window.addEventListener('scm:session-ended', clearSession);
}

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

export function formatRupiah(number) {
    if (number === null || number === undefined) return 'Rp 0';
    return rupiahFormatter.format(number);
}

export function formatDate(dateString) {
    if (!dateString || dateString === '-') return '-';
    const s = String(dateString).trim();
    if (!s) return '-';

    // 1. If already DD-MM-YYYY or DD/MM/YYYY or DD.MM.YYYY
    const dmy = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
    if (dmy) {
        const day = String(dmy[1]).padStart(2, '0');
        const month = String(dmy[2]).padStart(2, '0');
        const year = dmy[3];
        return `${day}-${month}-${year}`;
    }

    // 2. If YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
    const ymd = s.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})/);
    if (ymd) {
        const year = ymd[1];
        const month = String(ymd[2]).padStart(2, '0');
        const day = String(ymd[3]).padStart(2, '0');
        return `${day}-${month}-${year}`;
    }

    // 3. Fallback to Date object parsing
    try {
        const d = new Date(s);
        if (!isNaN(d.getTime())) {
            const day = String(d.getDate()).padStart(2, '0');
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const year = d.getFullYear();
            return `${day}-${month}-${year}`;
        }
    } catch (e) {}

    return s;
}

export function formatUploadDate(dateString) {
    if (!dateString) return '-';
    // Return immediately if already cleanly formatted with comma
    if (!dateString.includes('T') && !dateString.includes('Z') && !dateString.includes('.000')) {
        return dateString;
    }
    try {
        const d = new Date(dateString);
        if (isNaN(d.getTime())) return dateString;
        return new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }).format(d).replace(':', '.');
    } catch (e) {
        return dateString;
    }
}

export function getCompleteness(program) {
    if (!program || !program.documents) {
        return { count: 0, total: 3, status: 'Belum Lengkap', badgeType: 'danger' };
    }
    const docTypes = new Set((program.documents || []).map(d => d.document_type));
    let count = 0;
    if (docTypes.has('invoice')) count++;
    if (docTypes.has('faktur_pajak')) count++;
    if (docTypes.has('mou')) count++;

    if (count === 3) {
        return { count: 3, total: 3, status: 'Lengkap', badgeType: 'success' };
    }
    if (count > 0) {
        return { count, total: 3, status: 'Sebagian', badgeType: 'warning' };
    }
    return { count: 0, total: 3, status: 'Belum Lengkap', badgeType: 'danger' };
}

export function getMissingDocuments(program) {
    if (!program) return [];
    const docTypes = (program.documents || []).map(d => d.document_type);
    const missing = [];
    if (!docTypes.includes('invoice')) missing.push('Invoice');
    if (!docTypes.includes('faktur_pajak')) missing.push('Faktur Pajak');
    if (!docTypes.includes('mou')) missing.push('Memo/DO');
    return missing;
}

export function getProgramMonth(dateString) {
    if (!dateString) return '-';
    try {
        const months = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
        ];
        const s = String(dateString).trim();
        for (const m of months) {
            if (s.toLowerCase().includes(m.toLowerCase())) return m;
        }
        // DD-MM-YYYY or DD/MM/YYYY or DD.MM.YYYY
        const dmy = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
        if (dmy) {
            const mIndex = parseInt(dmy[2], 10) - 1;
            if (mIndex >= 0 && mIndex < 12) return months[mIndex];
        }
        // YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
        const ymd = s.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})/);
        if (ymd) {
            const mIndex = parseInt(ymd[2], 10) - 1;
            if (mIndex >= 0 && mIndex < 12) return months[mIndex];
        }
        // MM/YYYY or MM-YYYY
        const my = s.match(/^(\d{1,2})[\/\-\.](\d{4})/);
        if (my) {
            const mIndex = parseInt(my[1], 10) - 1;
            if (mIndex >= 0 && mIndex < 12) return months[mIndex];
        }
        const d = new Date(s);
        if (!isNaN(d.getTime())) {
            return new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(d);
        }
    } catch (e) {}
    return '-';
}

export function getProgramYear(dateString) {
    if (!dateString) return '';
    try {
        const s = String(dateString).trim();
        const match = s.match(/(?:^|[\/\-\.\s])(\d{4})(?:$|[\/\-\.\sT])/);
        if (match) {
            return match[1];
        }
        const d = new Date(s);
        if (!isNaN(d.getTime())) {
            return String(d.getFullYear());
        }
    } catch (e) {}
    return '';
}

export function getProgramMonthNumber(dateString) {
    if (!dateString) return null;
    try {
        const s = String(dateString).trim();
        const dmy = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
        if (dmy) {
            const m = parseInt(dmy[2], 10);
            if (m >= 1 && m <= 12) return m;
        }
        const ymd = s.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})/);
        if (ymd) {
            const m = parseInt(ymd[2], 10);
            if (m >= 1 && m <= 12) return m;
        }
        const my = s.match(/^(\d{1,2})[\/\-\.](\d{4})/);
        if (my) {
            const m = parseInt(my[1], 10);
            if (m >= 1 && m <= 12) return m;
        }
        const d = new Date(s);
        if (!isNaN(d.getTime())) {
            return d.getMonth() + 1;
        }
    } catch (e) {}
    return null;
}

export function getProgramCompanyName(program) {
    if (!program) return 'PT SCM Nusantara';
    if (program.company_name) return program.company_name;
    if (program.company) return program.company;
    
    const companies = [
        'PT SCM Nusantara',
        'PT SCM Solusi Indonesia',
        'PT SCM Logistik Utama',
        'PT Surya Citra Media Tbk'
    ];
    const idNum = typeof program.id === 'number' ? program.id : (parseInt(String(program.id).replace(/\D/g, ''), 10) || 1);
    return companies[(idNum - 1) % companies.length];
}

export function getProgramBrand(program) {
    if (!program) return 'SCM';
    if (program.brand) return program.brand;

    const title = (program.title || program.program_name || '').toLowerCase();
    const comp = (program.company_name || '').toLowerCase();
    if (title.includes('sctv') || comp.includes('sctv')) return 'SCTV';
    if (title.includes('indosiar') || comp.includes('indosiar')) return 'Indosiar';
    if (title.includes('vidio') || comp.includes('vidio')) return 'Vidio';
    if (title.includes('moji') || comp.includes('moji')) return 'Moji';
    if (title.includes('mentari') || comp.includes('mentari')) return 'Mentari TV';

    return 'SCM';
}

export function getProgramPoSjNumber(program) {
    if (!program) return '-';
    if (program.po_sj_number) return program.po_sj_number;
    if (program.no_po_sj) return program.no_po_sj;
    if (program.po_number && program.sj_number) return `${program.po_number} / ${program.sj_number}`;
    if (program.po_number) return program.po_number;
    if (program.mou_number) return program.mou_number;
    
    const idStr = String(program.id).padStart(4, '0');
    return `PO/2025/${idStr}`;
}

export const monthsList = [
    { value: 'all', label: 'Semua Bulan' },
    { value: '1', label: 'Januari' },
    { value: '2', label: 'Februari' },
    { value: '3', label: 'Maret' },
    { value: '4', label: 'April' },
    { value: '5', label: 'Mei' },
    { value: '6', label: 'Juni' },
    { value: '7', label: 'Juli' },
    { value: '8', label: 'Agustus' },
    { value: '9', label: 'September' },
    { value: '10', label: 'Oktober' },
    { value: '11', label: 'November' },
    { value: '12', label: 'Desember' }
];

export const PPH_OPTIONS = [
    { value: 'NON_PPH', label: 'Non PPh', rate: 0 },
    { value: 'PPH_21', label: 'PPh 21 (2,5%)', rate: 0.025 },
    { value: 'PPH_23', label: 'PPh 23 (2%)', rate: 0.02 },
    { value: 'PPH_4_2', label: 'PPh 4 Ayat 2 (10%)', rate: 0.10 },
    { value: 'PPH_23_BONUS', label: 'PPh 23 Atas Bonus (15%)', rate: 0.15 }
];

export function getPphLabel(type) {
    if (!type) return 'Non PPh';
    const found = PPH_OPTIONS.find(opt => opt.value === type);
    if (found) return found.label;
    if (type === 'PPH_21') return 'PPh 21 (2,5%)';
    if (type === 'PPH_23') return 'PPh 23 (2%)';
    if (type === 'PPH_4_2') return 'PPh 4 Ayat 2 (10%)';
    if (type === 'PPH_23_BONUS') return 'PPh 23 Atas Bonus (15%)';
    return type;
}

export function calculatePphAmount(dpp, pphType) {
    const numDpp = Number(dpp) || 0;
    const found = PPH_OPTIONS.find(opt => opt.value === pphType);
    if (!found || !found.rate) return 0;
    return Math.round(numDpp * found.rate);
}

export function mapBackendProgram(p) {
    if (!p) return null;
    return {
        id: String(p.id),
        program_name: p.title || p.program_name || '',
        supplier: p.supplier || '',
        category: p.category || 'Logistik',
        brand: p.brand || getProgramBrand(p),
        company_name: p.company_name || p.company || getProgramCompanyName(p),
        kode_gudang: p.kode_gudang || p.warehouse_code || '',
        po_sj_number: p.po_sj_number || p.no_po_sj || getProgramPoSjNumber(p),
        npwp: p.npwp || '01.000.000.0-000.000',
        invoice_number: p.invoice_no !== undefined && p.invoice_no !== null ? p.invoice_no : (p.invoice_number || ''),
        invoice_no: p.invoice_no !== undefined && p.invoice_no !== null ? p.invoice_no : (p.invoice_number || ''),
        dpp: Number(p.dpp_amount ?? p.dpp) || 0,
        ppn: Number(p.ppn_amount ?? p.ppn) || 0,
        total_invoice: Number(p.total_amount ?? p.total_invoice) || 0,
        payment_status: p.payment_status || 'WAITING PAYMENT',
        pph_type: p.pph_type || 'NON_PPH',
        pph: Number(p.pph_amount ?? p.pph) || 0,
        faktur_number: p.faktur_number !== undefined && p.faktur_number !== null ? p.faktur_number : (p.tax_invoice_number || ''),
        tax_invoice_number: p.faktur_number !== undefined && p.faktur_number !== null ? p.faktur_number : (p.tax_invoice_number || ''),
        faktur_date: p.faktur_date ? String(p.faktur_date).slice(0, 10) : (p.tax_invoice_date ? String(p.tax_invoice_date).slice(0, 10) : ''),
        tax_invoice_date: p.faktur_date ? String(p.faktur_date).slice(0, 10) : (p.tax_invoice_date ? String(p.tax_invoice_date).slice(0, 10) : ''),
        tax_notes: p.tax_notes || '',
        is_verified: !!p.is_verified,
        program_date: p.due_date ? String(p.due_date).slice(0, 10) : (p.program_date || ''),
        status: p.status || 'Perlu Tindakan',
        documents: withoutDeletedDocs(p.documents).map(d => ({
            id: String(d.id),
            document_type: d.type === 'faktur' ? 'faktur_pajak' : (d.type === 'memo' ? 'mou' : (d.document_type || d.type)),
            file_name: d.file_name,
            file_size: d.file_size,
            file_url: d.file_url || (d.file_path ? '/' + d.file_path : null),
            file_path: d.file_path || null,
            file_data: d.file_data || null,
            uploaded_at: formatUploadDate(d.uploaded_at) || 'Baru diunggah',
            uploaded_by: d.uploaded_by || 'Admin SCM'
        }))
    };
}

// useTaxStore() dipanggil di banyak komponen sekaligus. Request yang sama yang sedang berjalan
// dipakai bersama, supaya membuka satu halaman tidak memicu puluhan request kembar.
const inflightRequests = new Map();

function dedupe(key, fn) {
    if (!inflightRequests.has(key)) {
        inflightRequests.set(key, Promise.resolve().then(fn).finally(() => inflightRequests.delete(key)));
    }
    return inflightRequests.get(key);
}

export function summarizeDashboard(programs) {
    let totalInvoice = 0;
    let totalDpp = 0;
    let totalPpn = 0;
    let lengkapCount = 0;
    let sebagianCount = 0;
    let belumLengkapCount = 0;

    programs.forEach(p => {
        totalInvoice += Number(p.total_invoice) || 0;
        totalDpp += Number(p.dpp) || 0;
        totalPpn += Number(p.ppn) || 0;

        const c = getCompleteness(p);
        if (c.count === 3) lengkapCount++;
        else if (c.count > 0) sebagianCount++;
        else belumLengkapCount++;
    });

    return {
        totalPrograms: programs.length,
        totalInvoice,
        totalDpp,
        totalPpn,
        siapAudit: lengkapCount,
        lengkapCount,
        sebagianCount,
        belumLengkapCount,
    };
}

export const useTaxStore = () => {
    const programs = computed(() => state.programs);

    const dashboardPrograms = computed(() => {
        const yr = state.selectedFiscalYear;
        if (!yr || yr === 'all' || yr === 'Semua') {
            return state.programs;
        }
        return state.programs.filter(p => {
            const d = p.program_date || p.due_date || '';
            return getProgramYear(d) === String(yr);
        });
    });

    const summaryMetrics = computed(() => summarizeDashboard(dashboardPrograms.value));

    const needAttentionPrograms = computed(() => {
        // Return up to 5 programs that are incomplete or partial, prioritizing partial that only need 1 doc
        return dashboardPrograms.value
            .filter(p => (p.documents?.length || 0) < 3)
            .sort((a, b) => {
                const countA = a.documents?.length || 0;
                const countB = b.documents?.length || 0;
                // show 2/3 first so user can quickly make them complete
                return countB - countA;
            })
            .slice(0, 5)
            .map(p => ({
                id: p.id,
                name: p.program_name,
                supplier: p.supplier,
                invoiceNumber: p.invoice_number,
                total: p.total_invoice,
                missingDocs: getMissingDocuments(p).join(', ') || 'Semua Dokumen',
                currentCount: p.documents?.length || 0,
            }));
    });

    function setFiscalYear(year) {
        state.selectedFiscalYear = String(year);
        try {
            localStorage.setItem('scm_fiscal_year', String(year));
        } catch (e) {}
    }

    const masterCategories = computed(() => state.masterData?.categories || []);
    const masterBrands = computed(() => state.masterData?.brands || []);
    const masterCompanies = computed(() => state.masterData?.companies || []);
    const masterWarehouses = computed(() => state.masterData?.warehouses || []);
    const masterSuppliers = computed(() => state.masterData?.suppliers || []);
    const masterPaymentStatuses = computed(() => state.masterData?.payment_statuses || []);

    const suppliersList = computed(() => {
        const set = new Set();
        (state.masterData?.suppliers || []).forEach(s => {
            if (s.name) set.add(s.name);
        });
        state.programs.forEach(p => {
            if (p.supplier) set.add(p.supplier);
        });
        return Array.from(set).sort();
    });

    const categoriesList = computed(() => {
        const set = new Set();
        (state.masterData?.categories || []).forEach(c => set.add(c));
        state.programs.forEach(p => {
            if (p.category) set.add(p.category);
        });
        return ['Semua Kategori', ...Array.from(set).sort()];
    });

    const companiesList = computed(() => {
        const set = new Set();
        (state.masterData?.companies || []).forEach(c => set.add(c));
        state.programs.forEach(p => {
            const c = getProgramCompanyName(p);
            if (c) set.add(c);
        });
        return ['Semua Company', ...Array.from(set).sort()];
    });

    const brandsList = computed(() => {
        const set = new Set();
        (state.masterData?.brands || []).forEach(b => set.add(b));
        state.programs.forEach(p => {
            const b = p.brand || getProgramBrand(p);
            if (b) set.add(b);
        });
        return ['Semua Brand', ...Array.from(set).sort()];
    });

    const warehousesList = computed(() => {
        const set = new Set();
        (state.masterData?.warehouses || []).forEach(w => {
            if (w.code) set.add(w.code);
        });
        state.programs.forEach(p => {
            if (p.kode_gudang) set.add(p.kode_gudang);
        });
        return Array.from(set).sort();
    });

    function normalizeFilterSelection(raw, ignored = ['all']) {
        const list = Array.isArray(raw) ? raw : (raw ? [raw] : []);
        return list.map(v => String(v)).filter(v => v && !ignored.includes(v));
    }

    function matchesStatusFilter(p, status) {
        const comp = getCompleteness(p);
        const docTypes = (p.documents || []).map(d => d.document_type);

        if (status === 'lengkap' || status === 'Dokumen Lengkap') {
            return comp.count === 3;
        }
        if (status === 'terverifikasi' || status === 'Terverifikasi Pajak') {
            return docTypes.includes('faktur_pajak');
        }
        if (status === 'kurang_faktur' || status === 'Kurang Faktur Pajak') {
            return !docTypes.includes('faktur_pajak');
        }
        if (status === 'kurang_mou' || status === 'Kurang Memo/MOU' || status === 'Kurang Memo/DO') {
            return !docTypes.includes('mou');
        }
        if (status === 'kurang_invoice' || status === 'Kurang Invoice') {
            return !docTypes.includes('invoice');
        }
        if (status === 'belum_ada' || status === 'Belum Ada Dokumen' || status === 'belum') {
            return comp.count === 0;
        }
        if (status === 'sebagian') {
            return comp.count > 0 && comp.count < 3;
        }
        return true;
    }

    const filteredPrograms = computed(() => {
        const query = (state.searchQuery || '').toLowerCase().trim();
        const categories = normalizeFilterSelection(state.selectedCategory, ['all', 'Semua Kategori']);
        const brands = normalizeFilterSelection(state.selectedBrand, ['all', 'Semua Brand']);
        const statuses = normalizeFilterSelection(state.selectedStatus);
        const suppliers = normalizeFilterSelection(state.selectedSupplier, ['all', 'Semua Supplier']);
        const months = normalizeFilterSelection(state.selectedMonth);
        const years = normalizeFilterSelection(state.selectedProgramYear);
        const companies = normalizeFilterSelection(state.selectedCompany, ['all', 'Semua Company']);
        const payStatuses = normalizeFilterSelection(state.selectedPaymentStatus);

        return state.programs.filter(p => {
            // Search filter
            if (query) {
                const matchName = (p.program_name || '').toLowerCase().includes(query);
                const matchSupplier = (p.supplier || '').toLowerCase().includes(query);
                const matchInvoice = (p.invoice_number || '').toLowerCase().includes(query);
                const matchNpwp = (p.npwp || '').toLowerCase().includes(query);
                const matchCompany = getProgramCompanyName(p).toLowerCase().includes(query);
                const matchKodeGudang = (p.kode_gudang || '').toLowerCase().includes(query);
                const matchPoSj = getProgramPoSjNumber(p).toLowerCase().includes(query);
                const matchCategory = (p.category || '').toLowerCase().includes(query);
                const matchFaktur = (p.faktur_number || '').toLowerCase().includes(query);
                const matchFakturDate = (p.faktur_date || '').toLowerCase().includes(query);
                if (!matchName && !matchSupplier && !matchInvoice && !matchNpwp && !matchCompany && !matchKodeGudang && !matchPoSj && !matchCategory && !matchFaktur && !matchFakturDate) {
                    return false;
                }
            }

            if (years.length > 0 && !years.includes(String(getProgramYear(p.program_date || p.due_date)))) {
                return false;
            }

            // Month filter
            if (months.length > 0) {
                const pMonth = String(getProgramMonthNumber(p.program_date || p.due_date));
                if (!months.includes(pMonth)) {
                    return false;
                }
            }

            // Category filter
            if (categories.length > 0 && !categories.includes(p.category)) {
                return false;
            }

            // Brand filter
            if (brands.length > 0) {
                const pBrand = p.brand || getProgramBrand(p);
                if (!brands.includes(pBrand)) {
                    return false;
                }
            }

            // Company filter
            if (companies.length > 0) {
                const compName = getProgramCompanyName(p);
                if (!companies.includes(compName)) {
                    return false;
                }
            }

            // Supplier filter
            if (suppliers.length > 0 && !suppliers.includes(p.supplier)) {
                return false;
            }

            // Status filter (cocok jika memenuhi salah satu status yang dipilih)
            if (statuses.length > 0 && !statuses.some(s => matchesStatusFilter(p, s))) {
                return false;
            }

            // Payment status filter
            if (payStatuses.length > 0 && !payStatuses.includes(paymentStatus(p.payment_status).value)) {
                return false;
            }

            return true;
        }).sort((a, b) => {
            if (state.sortBy === 'date-desc') {
                return new Date(b.program_date) - new Date(a.program_date);
            }
            if (state.sortBy === 'date-asc') {
                return new Date(a.program_date) - new Date(b.program_date);
            }
            if (state.sortBy === 'total-desc') {
                return (b.total_invoice || 0) - (a.total_invoice || 0);
            }
            if (state.sortBy === 'name-asc') {
                return (a.program_name || '').localeCompare(b.program_name || '');
            }
            return 0;
        });
    });

    function getProgramById(id) {
        return state.programs.find(p => String(p.id) === String(id));
    }

    async function addProgram(newProg) {
        const dppVal = Number(newProg.dpp) || 0;
        const ppnVal = Number(newProg.ppn) || 0;
        const totalVal = Number(newProg.total_invoice) || (dppVal + ppnVal);

        const payload = {
            program_name: newProg.program_name.trim(),
            category: newProg.category || 'Logistik',
            brand: (newProg.brand || 'SCM').trim(),
            company_name: (newProg.company_name || 'PT SCM Nusantara').trim(),
            kode_gudang: (newProg.kode_gudang || '').trim(),
            po_sj_number: (newProg.po_sj_number || '').trim(),
            program_date: newProg.program_date || new Date().toISOString().split('T')[0],
            supplier: newProg.supplier.trim(),
            npwp: (newProg.npwp || '').trim(),
            invoice_number: (newProg.invoice_number || '').trim(),
            payment_status: newProg.payment_status || 'WAITING PAYMENT',
            dpp: dppVal,
            ppn: ppnVal,
            total_invoice: totalVal,
            pph_type: newProg.pph_type || 'NON_PPH',
            pph: Number(newProg.pph) || 0,
            pph_amount: Number(newProg.pph) || 0,
            faktur_number: newProg.faktur_number || newProg.tax_invoice_number || '',
            faktur_date: newProg.faktur_date || newProg.tax_invoice_date || null,
            tax_notes: newProg.tax_notes || '',
            is_verified: !!newProg.is_verified,
        };

        try {
            const res = await apiFetch('/api/programs', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (res.ok && data.success && data.program) {
                const mapped = mapBackendProgram(data.program);
                state.programs.unshift(mapped);
                notify(`Program "${mapped.program_name}" berhasil ditambahkan.`);
                return mapped;
            } else if (!res.ok) {
                // Ditolak server (mis. data sudah terdaftar), jangan disimpan lewat fallback lokal
                notify(data.message || 'Gagal menambahkan program.', 'error');
                return null;
            }
        } catch (e) {
            console.warn('Gagal menambahkan program:', e);
        }
        notify('Program tidak tersimpan di server.', 'error');
        return null;
    }

    async function updateProgram(id, updatedData) {
        const index = state.programs.findIndex(p => String(p.id) === String(id));
        if (index === -1) return { success: false, message: 'Program tidak ditemukan.' };

        if (!canEditProgram.value) {
            notify('Anda tidak memiliki wewenang untuk mengubah data program.', 'error');
            return { success: false, message: 'Forbidden' };
        }

        const payload = { ...updatedData };
        if (updatedData.invoice_number !== undefined) payload.invoice_no = updatedData.invoice_number;
        if (['dpp', 'dpp_amount', 'ppn', 'ppn_amount'].some(key => key in payload)) {
            const current = state.programs[index];
            const dpp = Number(payload.dpp ?? payload.dpp_amount ?? current.dpp);
            const ppn = Number(payload.ppn ?? payload.ppn_amount ?? current.ppn);
            payload.total_amount = dpp + ppn;
        }

        // Formulir lengkap juga memuat nilai hanya-baca. Kirim hanya bagian yang boleh diedit.
        if (!canEditPurchase.value) {
            for (const key of ['title', 'program_name', 'supplier', 'npwp', 'category', 'brand', 'company_name',
                'kode_gudang', 'warehouse_code', 'po_sj_number', 'no_po_sj']) delete payload[key];
        }
        if (!canEditFinance.value) {
            for (const key of ['invoice_no', 'invoice_number', 'dpp_amount', 'dpp', 'ppn_amount', 'ppn', 'total_amount',
                'total_invoice', 'payment_status', 'pph_type', 'pph_amount', 'pph', 'faktur_number', 'tax_invoice_number',
                'faktur_date', 'tax_invoice_date', 'tax_notes', 'is_verified', 'due_date', 'program_date', 'status']) delete payload[key];
        }

        try {
            const res = await apiFetch(`/api/programs/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (res.ok && data.success && data.program) {
                const mapped = mapBackendProgram(data.program);
                if ((!mapped.documents || mapped.documents.length === 0) && state.programs[index]?.documents?.length) {
                    mapped.documents = state.programs[index].documents;
                }
                state.programs[index] = {
                    ...state.programs[index],
                    ...mapped,
                    invoice_no: mapped.invoice_no,
                    invoice_number: mapped.invoice_number,
                    faktur_number: mapped.faktur_number,
                    tax_invoice_number: mapped.tax_invoice_number,
                    faktur_date: mapped.faktur_date,
                    tax_invoice_date: mapped.tax_invoice_date
                };
                state.programs = [...state.programs];
                notify(`Data program "${mapped.program_name}" berhasil diperbarui.`);
                return { success: true, program: state.programs[index] };
            } else if (!res.ok) {
                notify(data.message || 'Gagal menyimpan perubahan.', 'error');
                return { success: false, message: data.message };
            }
        } catch (e) {
            console.warn('Gagal menyimpan program:', e);
        }
        const message = 'Perubahan tidak tersimpan di server.';
        notify(message, 'error');
        return { success: false, message };
    }

    async function updatePaymentStatus(id, paymentStatus) {
        return await updateProgram(id, { payment_status: paymentStatus });
    }

    async function analyzeDocumentAi(id, docId, isBackground = false) {
        if (isBackground) {
            notify('AI sedang membaca nomor dokumen...', 'info');
        }
        try {
            const res = await apiFetch(`/api/programs/${id}/documents/${docId}/analyze`, {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                }
            });
            const data = await res.json();
            if (res.ok && data.success && data.program) {
                const idx = state.programs.findIndex(p => String(p.id) === String(id));
                if (idx !== -1) {
                    state.programs[idx] = mapBackendProgram(data.program);
                    state.programs = [...state.programs];
                }
                notify(data.message || 'Analisis AI selesai.');
                return { success: true, ai_analysis: data.ai_analysis, program: data.program };
            } else {
                // Juga saat berjalan di latar: tanpa pesan, pengguna mengira datanya tidak tersimpan
                notify(
                    data.message || (isBackground ? 'AI belum bisa membaca dokumen ini. Isi nomornya secara manual.' : 'Gagal menganalisis dokumen dengan AI.'),
                    isBackground ? 'warning' : 'error'
                );
                return { success: false, message: data.message };
            }
        } catch (e) {
            notify('Koneksi ke server AI gagal: ' + e.message, isBackground ? 'warning' : 'error');
            return { success: false, message: e.message };
        }
    }

    async function deleteProgram(id) {
        const program = getProgramById(id);
        if (!program || !canDeleteProgram.value) return false;
        try {
            const res = await apiFetch(`/api/programs/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (!res.ok || !data.success) {
                notify(data.message || 'Program gagal dihapus.', 'error');
                return false;
            }
            state.programs = state.programs.filter(p => String(p.id) !== String(id));
            notify(`Program "${program.program_name}" telah dihapus.`, 'warning');
            return true;
        } catch {
            notify('Program gagal dihapus.', 'error');
            return false;
        }
    }

    async function uploadDocument(programId, docType, fileInfo) {
        const prog = getProgramById(programId);
        if (!prog) return false;
        if (!prog.documents) prog.documents = [];

        if (!canUploadDoc(docType)) {
            notify(`Role ${state.currentUser?.role || 'Staff'} tidak memiliki hak akses mengunggah dokumen ${getDocTypeLabel(docType)}.`, 'error');
            return false;
        }

        // Upload to server if real file is present
        if (fileInfo.file) {
            try {
                const formData = new FormData();
                formData.append('file', fileInfo.file);
                formData.append('document_type', docType);
                formData.append('file_name', fileInfo.name);
                formData.append('async_ai', '1');

                const res = await apiFetch(`/api/programs/${programId}/documents`, {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json',
                    },
                    body: formData
                });
                if (res.ok) {
                    const data = await res.json();
                    const docId = data.document?.id;
                    if (data.program) {
                        const idx = state.programs.findIndex(p => String(p.id) === String(programId));
                        if (idx !== -1) {
                            state.programs[idx] = mapBackendProgram(data.program);
                            if (fileInfo.dataUrl) {
                                saveDocumentBlob(docId, fileInfo.dataUrl, fileInfo.name, fileInfo.type);
                            }
                            notify(data.message || `Dokumen ${getDocTypeLabel(docType)} berhasil diunggah.`);

                            // AI di latar hanya membaca nomornya: No. Invoice dari invoice, No. Faktur dari faktur pajak
                            if (canEditFinance.value && docId && ['invoice', 'faktur_pajak', 'faktur'].includes(docType)) {
                                setTimeout(() => {
                                    analyzeDocumentAi(programId, docId, true);
                                }, 150);
                            }
                            return true;
                        }
                    }
                } else {
                    // Server menolak berkas: jangan tampilkan seolah tersimpan, karena hilang saat halaman dimuat ulang
                    const err = await res.json().catch(() => ({}));
                    notify(err.message || `Dokumen ${getDocTypeLabel(docType)} gagal diunggah (HTTP ${res.status}).`, 'error');
                    return false;
                }
            } catch (err) {
                console.warn('Gagal mengunggah dokumen:', err);
            }
        }
        notify('Dokumen tidak tersimpan di server.', 'error');
        return false;
    }

    // Unggah invoice / faktur pajak tanpa memilih program: server mengenali jenisnya lalu mencocokkan
    // lewat No. SJ (pada faktur: Referensi), No. Invoice, atau No. Faktur, dengan badan usaha yang sama.
    // Hasil: status 'matched' | 'duplicate' | 'review' (pilih dari candidates) | 'failed'.
    // Pilihan manual dikirim ulang dengan programId + documentType + number hasil bacaan sebelumnya,
    // dan logId agar baris riwayat yang sama diperbarui.
    async function autoUploadDocument(file, { programId = null, documentType = null, number = null, logId = null } = {}) {
        const formData = new FormData();
        formData.append('file', file);
        if (programId) formData.append('program_id', programId);
        if (documentType) formData.append('document_type', documentType);
        if (number) formData.append('number', number);
        if (logId) formData.append('log_id', logId);

        try {
            const res = await apiFetch('/api/documents/auto-upload', {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                },
                body: formData
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                const validationError = data.errors ? Object.values(data.errors)[0]?.[0] : null;
                return { status: 'failed', message: validationError || data.message || `Gagal diunggah (HTTP ${res.status}).` };
            }
            if (data.program) {
                const mapped = mapBackendProgram(data.program);
                const idx = state.programs.findIndex(p => String(p.id) === mapped.id);
                if (idx !== -1) {
                    state.programs[idx] = mapped;
                } else {
                    state.programs.push(mapped);
                }
            }
            return data;
        } catch (e) {
            return { status: 'failed', message: 'Tidak dapat terhubung ke server.' };
        }
    }

    // Riwayat dokumen yang masuk (menu Riwayat)
    async function fetchDocumentLogs({ status = '', source = '', q = '', page = 1 } = {}) {
        const params = new URLSearchParams({ page: String(page) });
        if (status) params.set('status', status);
        if (source) params.set('source', source);
        if (q) params.set('q', q);
        try {
            const res = await apiFetch(`/api/document-logs?${params}`, { headers: { 'Accept': 'application/json' } });
            const data = await res.json();
            if (res.ok && data.success) {
                return { logs: data.logs, meta: data.meta };
            }
        } catch (e) {
            console.warn('Gagal memuat riwayat dokumen:', e);
        }
        return null;
    }

    async function skipDocumentLog(logId) {
        if (!logId) return;
        try {
            await apiFetch(`/api/document-logs/${logId}/skip`, { method: 'POST', headers: { 'Accept': 'application/json' } });
        } catch (e) {
            console.warn('Gagal mencatat berkas yang dilewati:', e);
        }
    }

    async function deleteDocument(programId, docIdentifier) {
        const prog = getProgramById(programId);
        if (!prog || !prog.documents) return false;
        const document = prog.documents.find(d => String(d.id) === String(docIdentifier));
        if (!document?.id) return false;
        try {
            const res = await apiFetch(`/api/programs/${programId}/documents/${encodeURIComponent(document.id)}`, {
                method: 'DELETE',
            });
            const data = await res.json();
            if (!res.ok || !data.success || !data.program) {
                notify(data.message || 'Dokumen gagal dihapus.', 'error');
                return false;
            }
            markDocAsDeleted(document);
            deleteDocumentBlob(document.id);
            const idx = state.programs.findIndex(p => String(p.id) === String(programId));
            if (idx !== -1) state.programs[idx] = mapBackendProgram(data.program);
            notify('Dokumen berhasil dihapus.', 'info');
            return true;
        } catch {
            notify('Dokumen gagal dihapus.', 'error');
            return false;
        }
    }

    async function loadDocumentContent(docId) {
        if (!docId) return null;
        for (const p of state.programs) {
            const d = (p.documents || []).find(doc => doc.id === docId);
            if (d && d.file_data) return d.file_data;
            if (d && d.file_url) return d.file_url;
        }
        const blob = await getDocumentBlob(docId);
        if (blob?.dataUrl) {
            for (const p of state.programs) {
                const d = (p.documents || []).find(doc => doc.id === docId);
                if (d) d.file_data = blob.dataUrl;
            }
            return blob.dataUrl;
        }
        return null;
    }

    async function importPrograms(rows, rawFile = null) {
        if (!rows || rows.length === 0) return 0;

        try {
            let res;
            if (rawFile) {
                const formData = new FormData();
                formData.append('file', rawFile);
                formData.append('programs', JSON.stringify(rows));

                res = await apiFetch('/api/programs/import', {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json',
                    },
                    body: formData
                });
            } else {
                res = await apiFetch('/api/programs/import', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                    },
                    body: JSON.stringify({ programs: rows })
                });
            }

            const contentType = res.headers.get('content-type') || '';
            let data;
            if (contentType.includes('application/json')) {
                data = await res.json();
            } else {
                const text = await res.text();
                throw new Error(`Respon server tidak valid (${res.status}): ${text.slice(0, 100)}`);
            }

            if (res.ok && data.success) {
                if (Array.isArray(data.programs)) {
                    state.programs = data.programs.map(mapBackendProgram);
                } else {
                    await fetchPrograms();
                }
                await fetchRawImports();
                const count = data.imported_count || rows.length;
                notify(data.message || `${count} program berhasil diimport dan disimpan.`, data.skipped_count ? 'warning' : 'success');
                return count;
            } else {
                const error = new Error(data.message || 'Gagal mengimpor program ke server.');
                error.duplicates = data.duplicates || [];
                throw error;
            }
        } catch (err) {
            // Pesan error ditampilkan di modal import, jadi tidak perlu toast lagi
            console.error('Import error:', err);
            throw err;
        }
    }

    const rawImports = ref([]);

    async function fetchRawImports() {
        try {
            const res = await apiFetch('/api/programs/raw-imports');
            const data = await res.json();
            if (res.ok && data.success) {
                rawImports.value = data.raw_imports || [];
            }
        } catch (e) {
            console.warn('Failed to fetch raw imports:', e);
        }
    }

    async function deleteRawImport(id) {
        try {
            const res = await apiFetch(`/api/programs/raw-imports/${id}`, {
                method: 'DELETE',
                headers: { 'Accept': 'application/json' }
            });
            if (res.ok) {
                rawImports.value = rawImports.value.filter(r => r.id !== id);
                notify('Riwayat file mentahan telah dihapus.', 'warning');
            }
        } catch (e) {
            console.warn('Failed to delete raw import:', e);
        }
    }

    function exportToCsv() {
        if (!canExportProgram.value) {
            notify('Role Anda tidak memiliki wewenang untuk mengekspor data.', 'error');
            return;
        }

        const rows = filteredPrograms.value;
        const dateStr = new Date().toISOString().slice(0, 10);

        if (window.XLSX) {
            const XLSX = window.XLSX;
            const headers = [
                "ID",
                "TANGGAL",
                "BULAN",
                "KATEGORI",
                "BRAND",
                "COMPANY NAME",
                "KODE GUDANG",
                "NO. PO/SJ",
                "PROGRAM",
                "SUPPLIER",
                "NPWP",
                "NO. INVOICE",
                "DPP (IDR)",
                "PPN (IDR)",
                "TOTAL INVOICE (IDR)",
                "NO. FAKTUR PAJAK",
                "TAX INVOICE DATE",
                "STATUS AUDIT",
                "DOKUMEN TERSEDIA"
            ];

            const dataRows = rows.map(p => {
                const comp = getCompleteness(p);
                const docs = (p.documents || []).map(d => getDocTypeLabel(d.document_type)).join(', ') || 'Belum Ada';
                return [
                    p.id,
                    p.program_date ? formatDate(p.program_date) : '-',
                    `${getProgramMonth(p.program_date)} ${getProgramYear(p.program_date)}`.trim() || '-',
                    p.category || '',
                    p.brand || getProgramBrand(p),
                    getProgramCompanyName(p),
                    p.kode_gudang || '-',
                    getProgramPoSjNumber(p),
                    p.program_name || '',
                    p.supplier || '',
                    p.npwp || '',
                    p.invoice_number || '',
                    Number(p.dpp) || 0,
                    Number(p.ppn) || 0,
                    Number(p.total_invoice) || 0,
                    p.faktur_number || '-',
                    p.faktur_date ? formatDate(p.faktur_date) : '-',
                    `${comp.count}/3 (${comp.status})`,
                    docs
                ];
            });

            const wb = XLSX.utils.book_new();
            const ws = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);

            // Set generous column widths for all 19 columns
            ws['!cols'] = [
                { wch: 8 },   // 0: ID
                { wch: 14 },  // 1: TANGGAL
                { wch: 16 },  // 2: BULAN
                { wch: 22 },  // 3: KATEGORI
                { wch: 16 },  // 4: BRAND
                { wch: 28 },  // 5: COMPANY NAME
                { wch: 18 },  // 6: KODE GUDANG
                { wch: 24 },  // 7: NO. PO/SJ
                { wch: 44 },  // 8: PROGRAM
                { wch: 40 },  // 9: SUPPLIER
                { wch: 24 },  // 10: NPWP
                { wch: 24 },  // 11: NO. INVOICE
                { wch: 20 },  // 12: DPP
                { wch: 18 },  // 13: PPN
                { wch: 22 },  // 14: TOTAL INVOICE
                { wch: 24 },  // 15: NO. FAKTUR PAJAK
                { wch: 20 },  // 16: TAX INVOICE DATE
                { wch: 22 },  // 17: STATUS AUDIT
                { wch: 32 }   // 18: DOKUMEN TERSEDIA
            ];

            // Format numbers (#,##0) on DPP (col 12), PPN (col 13), and TOTAL (col 14)
            for (let R = 1; R <= dataRows.length; ++R) {
                const dppRef = XLSX.utils.encode_cell({ r: R, c: 12 });
                const ppnRef = XLSX.utils.encode_cell({ r: R, c: 13 });
                const totRef = XLSX.utils.encode_cell({ r: R, c: 14 });

                if (ws[dppRef]) { ws[dppRef].t = 'n'; ws[dppRef].z = '#,##0'; }
                if (ws[ppnRef]) { ws[ppnRef].t = 'n'; ws[ppnRef].z = '#,##0'; }
                if (ws[totRef]) { ws[totRef].t = 'n'; ws[totRef].z = '#,##0'; }
            }

            XLSX.utils.book_append_sheet(wb, ws, 'Arsip SCM TaxVault');
            XLSX.writeFile(wb, `SCM_TaxVault_Arsip_Program_${dateStr}.xlsx`);
            notify("Data program berhasil diekspor ke file Excel (.xlsx).");
            return;
        }

        // CSV Fallback
        const headers = [
            "ID",
            "Tanggal",
            "Bulan",
            "Kategori",
            "Brand",
            "Company Name",
            "Kode Gudang",
            "No. PO/SJ",
            "Program",
            "Supplier",
            "NPWP",
            "No Invoice",
            "DPP (IDR)",
            "PPN (IDR)",
            "Total Invoice (IDR)",
            "No. Faktur Pajak",
            "Tax Invoice Date",
            "Kelengkapan Dokumen",
            "Dokumen Tersedia"
        ];

        const csvContent = [
            headers.join(','),
            ...rows.map(p => {
                const comp = getCompleteness(p);
                const docs = (p.documents || []).map(d => d.document_type).join('; ');
                return [
                    p.id,
                    `"${p.program_date ? formatDate(p.program_date) : '-'}"`,
                    `"${getProgramMonth(p.program_date)} ${getProgramYear(p.program_date)}"`,
                    `"${p.category || ''}"`,
                    `"${p.brand || getProgramBrand(p)}"`,
                    `"${getProgramCompanyName(p)}"`,
                    `"${p.kode_gudang || '-'}"`,
                    `"${getProgramPoSjNumber(p)}"`,
                    `"${(p.program_name || '').replace(/"/g, '""')}"`,
                    `"${(p.supplier || '').replace(/"/g, '""')}"`,
                    `"${p.npwp || ''}"`,
                    `"${p.invoice_number || ''}"`,
                    p.dpp || 0,
                    p.ppn || 0,
                    p.total_invoice || 0,
                    `"${p.faktur_number || '-'}"`,
                    `"${p.faktur_date ? formatDate(p.faktur_date) : '-'}"`,
                    `"${comp.count}/3 (${comp.status})"`,
                    `"${docs}"`
                ].join(',');
            })
        ].join('\n');

        const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `SCM_TaxVault_Arsip_Program_${dateStr}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        notify("Data program berhasil diexport ke file CSV.");
    }

    function notify(message, type = 'success') {
        state.activeNotification = {
            id: Date.now(),
            message,
            type,
            time: 'baru saja'
        };
        // Pesan panjang (mis. daftar data duplikat yang ditolak) butuh waktu baca lebih lama
        const duration = Math.min(12000, Math.max(4000, String(message).length * 60));
        setTimeout(() => {
            if (state.activeNotification && state.activeNotification.message === message) {
                state.activeNotification = null;
            }
        }, duration);
    }

    function getDocTypeLabel(docType) {
        if (docType === 'invoice') return 'Invoice';
        if (docType === 'faktur_pajak') return 'Faktur Pajak';
        if (docType === 'mou') return 'Memo/DO';
        return docType;
    }

    // Sync with Laravel Backend
    async function fetchUsers() {
        try {
            const res = await apiFetch('/api/admin/users');
            if (res.ok) {
                const data = await res.json();
                if (data.success && Array.isArray(data.users)) {
                    state.users = data.users;
                }
            }
        } catch (e) {
            console.warn('Failed to fetch users from backend, request failed:', e);
        }
    }

    async function fetchPrograms() {
        try {
            const res = await apiFetch('/api/programs');
            if (res.ok) {
                const data = await res.json();
                if (data.success && Array.isArray(data.programs)) {
                    state.programs = data.programs.map(mapBackendProgram);
                }
            }
        } catch (e) {
            console.warn('Failed to fetch programs from backend, request failed:', e);
        }
    }

    async function startSession(user) {
        clearSession();
        if (user?.status !== 'approved' || !normalizeRoleKey(user.role)) {
            return { success: false, message: 'Akses akun tidak aktif.' };
        }
        state.currentUser = user;
        state.isLoggingOut = false;
        await fetchRolePermissions();
        if (state.currentUser) {
            await Promise.all([
                hasPermission('view_programs') && fetchPrograms(),
                isAdmin.value && fetchUsers(),
                fetchMasterData(),
            ]);
        }
        return { success: !!state.currentUser, user };
    }

    async function restoreSession() {
        try {
            const resp = await apiFetch('/api/auth/me');
            if (resp.ok) {
                const data = await resp.json();
                if (data.success) return await startSession(data.user);
            }
        } catch {}
        clearSession();
        return { success: false };
    }

    async function registerUser({ name, phone, email, role, password }) {
        const cleanEmail = (email || '').trim().toLowerCase();
        const cleanPhone = (phone || '').trim();

        try {
            const resp = await apiFetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({
                    name: name.trim(),
                    email: cleanEmail,
                    phone: cleanPhone,
                    role: role || 'Gudang',
                    password: password,
                    password_confirmation: password
                })
            });

            const data = await resp.json();
            if (resp.ok && data.success) {
                notify(`Pendaftaran akun "${name}" berhasil dan menunggu persetujuan Admin.`);
                return {
                    success: true,
                    user: data.user,
                    message: data.message
                };
            } else {
                return {
                    success: false,
                    message: data.message || 'Gagal melakukan pendaftaran akun.'
                };
            }
        } catch (e) {
            return { success: false, message: 'Server tidak dapat dihubungi. Coba lagi.' };
        }
    }

    async function approveUser(userId) {
        try {
            const resp = await apiFetch(`/api/admin/users/${userId}/approve`, {
                method: 'POST',
                headers: { 'Accept': 'application/json' }
            });
            const data = await resp.json();
            if (resp.ok && data.success) {
                notify(data.message || 'Akun berhasil disetujui (ACC).');
                await fetchUsers();
                return true;
            }
        } catch (e) {}

        notify('Persetujuan akun gagal disimpan.', 'error');
        return false;
    }

    async function rejectUser(userId) {
        try {
            const resp = await apiFetch(`/api/admin/users/${userId}/reject`, {
                method: 'POST',
                headers: { 'Accept': 'application/json' }
            });
            const data = await resp.json();
            if (resp.ok && data.success) {
                notify(data.message || 'Pendaftaran akun telah ditolak.', 'warning');
                await fetchUsers();
                return true;
            }
        } catch (e) {}

        notify('Perubahan status akun gagal disimpan.', 'error');
        return false;
    }

    async function deleteUser(userId) {
        try {
            const resp = await apiFetch(`/api/admin/users/${userId}`, {
                method: 'DELETE',
                headers: { 'Accept': 'application/json' }
            });
            const data = await resp.json();
            if (resp.ok && data.success) {
                notify(data.message || 'Akun pengguna berhasil dihapus.', 'warning');
                await fetchUsers();
                return true;
            }
        } catch (e) {}

        notify('Akun gagal dihapus.', 'error');
        return false;
    }

    async function createUser(userData) {
        try {
            const resp = await apiFetch('/api/admin/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify(userData)
            });
            const data = await resp.json();
            if (resp.ok && data.success) {
                await fetchUsers();
                notify(`User "${data.user.name}" berhasil ditambahkan.`);
                return { success: true, user: data.user };
            }
            return { success: false, message: data.message || 'Gagal menambahkan user.' };
        } catch (e) {
            return { success: false, message: 'Gagal terhubung ke server.' };
        }
    }

    async function updateUser(userId, userData) {
        try {
            const resp = await apiFetch(`/api/admin/users/${userId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify(userData)
            });
            const data = await resp.json();
            if (resp.ok && data.success) {
                await fetchUsers();
                notify(data.message || `Data user "${data.user?.name}" berhasil diperbarui.`);
                return { success: true, user: data.user };
            }
            return { success: false, message: data.message || 'Gagal memperbarui user.' };
        } catch (e) {
            return { success: false, message: 'Gagal terhubung ke server.' };
        }
    }

    async function validatePasswordCredentials(email, password) {
        try {
            const resp = await apiFetch('/api/auth/validate-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await resp.json();
            if (resp.ok && data.success) {
                return startSession(data.user);
            }
            return {
                success: false,
                isPending: !!data.isPending,
                message: data.message || 'Email atau kata sandi salah.'
            };
        } catch (e) {
            return { success: false, message: 'Server tidak dapat dihubungi. Coba lagi.' };
        }
    }

    async function sendOtp(identifier) {
        try {
            const resp = await apiFetch('/api/auth/send-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({ identifier })
            });
            const data = await resp.json();

            if (resp.ok && data.success) {
                state.activeOtp = {
                    identifier,
                    phone: data.phone,
                    name: data.name,
                    expiresAt: Date.now() + 5 * 60 * 1000,
                };
                return {
                    success: true,
                    phone: data.phone,
                    name: data.name
                };
            }

            return {
                success: false,
                isPending: !!data.isPending,
                notRegistered: !!data.notRegistered || resp.status === 404,
                message: data.message || 'Gagal mengirimkan OTP via WhatsApp.'
            };
        } catch (e) {
            return { success: false, message: 'Server tidak dapat dihubungi. Coba lagi.' };
        }
    }

    async function verifyOtp(code) {
        const inputCode = String(code).trim();
        const activeIdentifier = state.activeOtp?.identifier || '';

        try {
            const resp = await apiFetch('/api/auth/verify-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({ otp: inputCode, identifier: activeIdentifier })
            });
            const data = await resp.json();

            if (resp.ok && data.success) {
                return startSession(data.user);
            }
            return { success: false, message: data.message || 'Kode OTP salah atau telah kedaluwarsa.' };
        } catch {
            return { success: false, message: 'Verifikasi gagal. Coba lagi.' };
        }
    }

    function beginLogout() {
        state.isLoggingOut = true;
        state.isImportModalOpen = false;
        state.isApprovalModalOpen = false;
        state.activeNotification = null;
    }

    async function logout() {
        try {
            const response = await apiFetch('/api/auth/logout', { method: 'POST' });
            if (!response.ok) throw new Error();
            clearSession();
            notify('Anda telah berhasil keluar dari sistem.', 'info');
            return true;
        } catch {
            notify('Gagal keluar dari server. Periksa koneksi dan coba lagi.', 'error');
            return false;
        } finally {
            state.isLoggingOut = false;
        }
    }

    const currentUser = computed(() => state.currentUser);
    const isLoggedIn = computed(() => !!state.currentUser);
    const isImportModalOpen = computed(() => state.isImportModalOpen);
    const isApprovalModalOpen = computed(() => state.isApprovalModalOpen);
    const isMobileSidebarOpen = computed(() => state.isMobileSidebarOpen);

    function toggleMobileSidebar() {
        state.isMobileSidebarOpen = !state.isMobileSidebarOpen;
    }

    function closeMobileSidebar() {
        state.isMobileSidebarOpen = false;
    }

    function openMobileSidebar() {
        state.isMobileSidebarOpen = true;
    }

    const allUsers = computed(() => state.users);
    const pendingUsers = computed(() => state.users.filter(u => u.status === 'pending'));
    const pendingUsersCount = computed(() => pendingUsers.value.length);
    const isAdmin = computed(() => {
        const role = state.currentUser?.role || '';
        return role === 'Admin SCM';
    });

    const isGudang = computed(() => {
        const role = (state.currentUser?.role || '').toLowerCase();
        return role.includes('gudang');
    });

    const isFinance = computed(() => {
        const role = (state.currentUser?.role || '').toLowerCase();
        return role.includes('finance') || role.includes('pajak');
    });

    const isScm = computed(() => {
        const role = (state.currentUser?.role || '').toLowerCase();
        return role.includes('scm') && !role.includes('admin');
    });

    function hasPermission(permissionKey, customRole = null) {
        const userRole = customRole || state.currentUser?.role || '';
        const roleKey = normalizeRoleKey(userRole);
        if (roleKey === 'Admin SCM') return true;
        const perms = state.rolePermissions?.[roleKey];
        if (!perms) return false;
        return Boolean(perms[permissionKey]);
    }

    const canViewMasterColumns = computed(() => {
        return hasPermission('view_master_columns');
    });

    const canViewFinanceColumns = computed(() => {
        return hasPermission('view_finance_columns');
    });

    function canUploadDoc(docType) {
        if (isAdmin.value) return true;
        const normalized = (docType || '').toLowerCase();
        if (normalized === 'mou' || normalized === 'memo' || normalized === 'do') {
            return hasPermission('upload_memo');
        }
        if (normalized === 'invoice') {
            return hasPermission('upload_invoice');
        }
        if (normalized === 'faktur' || normalized === 'faktur_pajak') {
            return hasPermission('upload_faktur');
        }
        return false;
    }

    function canDeleteDoc(docType) {
        if (isAdmin.value) return true;
        const normalized = (docType || '').toLowerCase();
        if (normalized === 'mou' || normalized === 'memo' || normalized === 'do') {
            return hasPermission('delete_memo');
        }
        if (normalized === 'invoice' || normalized === 'faktur' || normalized === 'faktur_pajak') {
            return hasPermission('delete_finance_doc');
        }
        return false;
    }

    const canEditPurchase = computed(() => {
        return hasPermission('edit_purchase');
    });

    const canEditFinance = computed(() => {
        return hasPermission('edit_finance');
    });

    const canEditProgram = computed(() => {
        return canEditPurchase.value || canEditFinance.value;
    });

    const canAddProgram = computed(() => {
        return hasPermission('add_program');
    });

    const canImportProgram = computed(() => {
        return hasPermission('import_program');
    });

    const canExportProgram = computed(() => {
        return hasPermission('export_program');
    });

    const canDeleteProgram = computed(() => {
        return hasPermission('delete_program');
    });

    async function fetchRolePermissions() {
        try {
            const resp = await apiFetch(isAdmin.value ? '/api/admin/role-permissions' : '/api/auth/permissions');
            if (resp.ok) {
                const data = await resp.json();
                if (data.success && data.permissions) {
                    state.rolePermissions = data.permissions;
                }
            }
        } catch (e) {
            console.warn('Gagal memuat role permissions dari server:', e);
        }
    }

    async function saveRolePermissions(newPermissions) {
        state.isSavingPermissions = true;
        try {
            const resp = await apiFetch('/api/admin/role-permissions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({ permissions: newPermissions })
            });
            const data = await resp.json();
            if (resp.ok && data.success) {
                state.rolePermissions = data.permissions;
                notify(data.message || 'Hak akses role berhasil disimpan.');
                return { success: true };
            }
            notify(data.message || 'Gagal menyimpan hak akses.', 'error');
            return { success: false, message: data.message };
        } catch (e) {
            notify('Gagal menyimpan hak akses.', 'error');
            return { success: false };
        } finally {
            state.isSavingPermissions = false;
        }
    }

    async function resetRolePermissions() {
        const defaults = JSON.parse(JSON.stringify(DEFAULT_ROLE_PERMISSIONS));
        return await saveRolePermissions(defaults);
    }

    async function fetchMasterData() {
        try {
            const resp = await apiFetch('/api/master-data');
            if (resp.ok) {
                const data = await resp.json();
                if (data.success && data.data) {
                    state.masterData = data.data;
                }
            }
        } catch (e) {
            console.warn('Gagal memuat data master dari server, menggunakan cache lokal:', e);
        }
    }

    async function addMasterItem(type, item) {
        try {
            const resp = await apiFetch('/api/master-data/item', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({ type, item })
            });
            const data = await resp.json();
            if (resp.ok && data.success) {
                state.masterData = data.data;
                _syncSharedPpnRules(data.data?.ppn_rules);
                notify(data.message || 'Item data master berhasil ditambahkan.');
                return { success: true, data: data.data };
            }
            notify(data.message || 'Gagal menambahkan item.', 'error');
            return { success: false, message: data.message };
        } catch (e) {
            return { success: false, message: 'Server tidak dapat dihubungi. Coba lagi.' };
        }
    }

    async function updateMasterItem(type, oldValue, item) {
        try {
            const resp = await apiFetch('/api/master-data/update-item', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({ type, oldValue, item })
            });
            const data = await resp.json();
            if (resp.ok && data.success) {
                state.masterData = data.data;
                _syncSharedPpnRules(data.data?.ppn_rules);
                notify(data.message || 'Item data master berhasil diperbarui.');
                return { success: true, data: data.data };
            }
            notify(data.message || 'Gagal memperbarui item.', 'error');
            return { success: false, message: data.message };
        } catch (e) {
            console.error('Gagal memperbarui item data master', e);
            return { success: false };
        }
    }

    async function deleteMasterItem(type, value) {
        try {
            const resp = await apiFetch('/api/master-data/delete-item', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({ type, value })
            });
            const data = await resp.json();
            if (resp.ok && data.success) {
                state.masterData = data.data;
                _syncSharedPpnRules(data.data?.ppn_rules);
                notify(data.message || 'Item data master berhasil dihapus.');
                return { success: true, data: data.data };
            }
            notify(data.message || 'Gagal menghapus item.', 'error');
            return { success: false };
        } catch (e) {
            console.error('Gagal menghapus item data master', e);
            return { success: false };
        }
    }

    async function resetMasterData() {
        try {
            const resp = await apiFetch('/api/master-data/reset', {
                method: 'POST',
                headers: { 'Accept': 'application/json' }
            });
            const data = await resp.json();
            if (resp.ok && data.success) {
                state.masterData = data.data;
                _syncSharedPpnRules(data.data?.ppn_rules);
                notify(data.message || 'Data master berhasil dikembalikan ke default.');
                return { success: true };
            }
        } catch (e) {
            return { success: false, message: 'Server tidak dapat dihubungi. Coba lagi.' };
        }
    }

    // Toggle/set PPN rule untuk kategori tertentu
    // isNonPpn = true -> kategori ini masuk daftar Non-PPN (0%)
    // isNonPpn = false -> hapus dari daftar Non-PPN (jadi 11%)
    async function setPpnRule(categoryName, isNonPpn) {
        const current = state.masterData.ppn_rules ?? DEFAULT_MASTER_DATA.ppn_rules;
        const others = current.filter(c => c.toLowerCase().trim() !== categoryName.toLowerCase().trim());
        return addMasterItem('ppn_rules', isNonPpn ? [...others, categoryName] : others);
    }

    function openImportModal() {
        if (!canImportProgram.value) {
            notify('Role Anda tidak memiliki wewenang untuk mengimpor data.', 'error');
            return;
        }
        state.isImportModalOpen = true;
    }

    function closeImportModal() {
        state.isImportModalOpen = false;
    }

    function openApprovalModal() {
        state.isApprovalModalOpen = true;
    }

    function closeApprovalModal() {
        state.isApprovalModalOpen = false;
    }

    return {
        state,
        programs,
        summaryMetrics,
        needAttentionPrograms,
        suppliersList,
        filteredPrograms,
        currentUser,
        isLoggedIn,
        isLoggingOut: computed(() => state.isLoggingOut),
        isAdmin,
        isGudang,
        isFinance,
        isScm,
        hasPermission,
        rolePermissions: computed(() => state.rolePermissions),
        isSavingPermissions: computed(() => state.isSavingPermissions),
        fetchRolePermissions,
        saveRolePermissions,
        resetRolePermissions,
        canViewMasterColumns,
        canViewFinanceColumns,
        canUploadDoc,
        canDeleteDoc,
        canEditPurchase,
        canEditFinance,
        canEditProgram,
        canAddProgram,
        canImportProgram,
        canExportProgram,
        canDeleteProgram,
        allUsers,
        pendingUsers,
        pendingUsersCount,
        isImportModalOpen,
        openImportModal,
        closeImportModal,
        isApprovalModalOpen,
        openApprovalModal,
        closeApprovalModal,
        registerUser,
        createUser,
        updateUser,
        approveUser,
        rejectUser,
        deleteUser,
        sendOtp,
        verifyOtp,
        validatePasswordCredentials,
        restoreSession,
        beginLogout,
        logout,
        getProgramById,
        addProgram,
        updateProgram,
        updatePaymentStatus,
        analyzeDocumentAi,
        deleteProgram,
        uploadDocument,
        autoUploadDocument,
        fetchDocumentLogs,
        skipDocumentLog,
        deleteDocument,
        loadDocumentContent,
        importPrograms,
        exportToCsv,
        rawImports,
        fetchRawImports,
        deleteRawImport,
        suppliersList,
        categoriesList,
        brandsList,
        companiesList,
        warehousesList,
        masterData: computed(() => state.masterData),
        masterCategories,
        masterBrands,
        masterCompanies,
        masterWarehouses,
        masterSuppliers,
        masterPaymentStatuses,
        masterPpnRules: computed(() => state.masterData?.ppn_rules || DEFAULT_MASTER_DATA.ppn_rules),
        fetchMasterData: () => dedupe('masterData', fetchMasterData),
        addMasterItem,
        updateMasterItem,
        deleteMasterItem,
        resetMasterData,
        setPpnRule,
        monthsList,
        getProgramMonth,
        getProgramYear,
        getProgramCompanyName,
        getProgramBrand,
        getProgramPoSjNumber,
        fetchPrograms,
        fetchUsers,
        notify,
        getDocTypeLabel,
        isMobileSidebarOpen,
        toggleMobileSidebar,
        closeMobileSidebar,
        openMobileSidebar,
        selectedFiscalYear: computed(() => state.selectedFiscalYear),
        setFiscalYear,
        dashboardPrograms,
    };
};

