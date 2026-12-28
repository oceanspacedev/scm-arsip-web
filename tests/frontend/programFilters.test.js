import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const storage = new Map();
globalThis.localStorage = {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
};

const { useTaxStore } = await import('../../resources/js/store/taxStore.js');

const samplePrograms = [
    {
        id: '1',
        program_name: 'Program Lengkap Realme',
        supplier: 'PT A',
        category: 'Purchase Order',
        brand: 'REALME',
        company_name: 'CV TOP',
        program_date: '2026-01-15',
        payment_status: 'PAID',
        documents: [
            { id: 'd1', document_type: 'invoice' },
            { id: 'd2', document_type: 'faktur_pajak' },
            { id: 'd3', document_type: 'mou' },
        ],
    },
    {
        id: '2',
        program_name: 'Program Sebagian Vivo',
        supplier: 'PT B',
        category: 'Marketing Service Fee',
        brand: 'VIVO',
        company_name: 'PT COMPLETE',
        program_date: '2026-02-20',
        payment_status: 'tempo',
        documents: [
            { id: 'd4', document_type: 'invoice' },
        ],
    },
    {
        id: '3',
        program_name: 'Program Kosong Oppo',
        supplier: 'PT C',
        category: 'Bonus',
        brand: 'OPPO',
        company_name: 'PT MEDIA',
        program_date: '2026-03-10',
        payment_status: 'WAITING PAYMENT',
        documents: [],
    },
];

describe('filter multi-pilih program', () => {
    const store = useTaxStore();

    beforeEach(() => {
        store.state.programs = samplePrograms;
        store.state.searchQuery = '';
        store.state.selectedCategory = [];
        store.state.selectedBrand = [];
        store.state.selectedStatus = [];
        store.state.selectedPaymentStatus = [];
        store.state.selectedSupplier = [];
        store.state.selectedMonth = [];
        store.state.selectedProgramYear = [];
        store.state.selectedCompany = [];
    });

    it('bisa memilih beberapa status dokumen sekaligus (mis. Dokumen Lengkap dan Sebagian)', () => {
        store.state.selectedStatus = ['Dokumen Lengkap', 'sebagian'];

        assert.deepEqual(store.filteredPrograms.value.map(p => p.id), ['2', '1']);
    });

    it('menggabungkan beberapa filter multi-pilih sekaligus (OR dalam satu filter, AND antar filter)', () => {
        store.state.selectedStatus = ['Dokumen Lengkap', 'sebagian', 'Belum Ada Dokumen'];
        store.state.selectedBrand = ['REALME', 'OPPO'];
        store.state.selectedPaymentStatus = ['PAID', 'WAITING PAYMENT'];

        assert.deepEqual(store.filteredPrograms.value.map(p => p.id), ['3', '1']);
    });

    it('menampilkan semua program saat filter dikosongkan', () => {
        assert.equal(store.filteredPrograms.value.length, 3);
    });
});
