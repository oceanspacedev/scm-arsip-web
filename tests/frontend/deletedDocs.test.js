import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';

// taxStore membaca localStorage saat modul dimuat; program uji disiapkan sebelum import
const storage = new Map([
    ['scm_taxvault_programs_v2', JSON.stringify([
        { id: '7', program_name: 'Program Uji', documents: [{ id: 'doc-hapus', document_type: 'invoice', file_name: 'INV-2026-000022.pdf', file_path: 'uploads/documents/doc_1.pdf' }] },
    ])],
]);
globalThis.localStorage = {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
};

const { markDocAsDeleted, mapBackendProgram, useTaxStore } = await import('../../resources/js/store/taxStore.js');

const visibleIds = (documents) => mapBackendProgram({ id: 5, documents }).documents.map((d) => d.id);

describe('dokumen yang sudah dihapus', () => {
    beforeEach(() => storage.delete('scm_deleted_doc_identifiers_v4'));

    const lama = { id: 'doc-lama', type: 'invoice', file_name: 'INV-2026-000022.pdf', file_path: 'uploads/documents/doc_1.pdf' };

    it('menyembunyikan dokumen yang dihapus selama server masih mengirim berkas yang sama', () => {
        markDocAsDeleted(lama);

        assert.deepEqual(visibleIds([lama]), []);
    });

    it('tetap menampilkan unggahan ulang berkas dengan nama yang sama', () => {
        markDocAsDeleted(lama);

        assert.deepEqual(
            visibleIds([lama, { id: 'doc-baru', type: 'invoice', file_name: 'INV-2026-000022.pdf', file_path: 'uploads/documents/doc_2.pdf' }]),
            ['doc-baru']
        );
    });

    it('menampilkan lagi foto WMS yang dikirim ulang dengan ID yang sama setelah dihapus', () => {
        const foto = { id: 'whms-po-uuid-1-do', type: 'memo', file_name: 'Foto DO - 2612000260.jpg', file_path: 'dokumen_program/934/doc_1.jpg' };
        markDocAsDeleted(foto);

        assert.deepEqual(visibleIds([{ ...foto, file_path: 'dokumen_program/934/doc_2.jpg' }]), ['whms-po-uuid-1-do']);
    });

    it('mengabaikan daftar dari versi sebelumnya yang dokumennya masih ada di server', () => {
        storage.set('scm_deleted_doc_identifiers_v2', JSON.stringify(['doc-lama', 'INV-2026-000022.pdf']));
        storage.set('scm_deleted_doc_identifiers_v3', JSON.stringify(['doc-lama']));

        assert.deepEqual(visibleIds([lama]), ['doc-lama']);
    });

    it('mengirim permintaan hapus ke server', async () => {
        mock.timers.enable({ apis: ['setTimeout'] }); // toast tidak perlu ditunggu
        const requests = [];
        globalThis.fetch = async (url, options = {}) => {
            requests.push(`${options.method || 'GET'} ${url}`);
            if (options.method === 'DELETE') {
                return { ok: true, json: async () => ({ success: true, program: { id: '7', title: 'Program Uji', documents: [] } }) };
            }
            return { ok: false, json: async () => ({}) };
        };

        const store = useTaxStore();
        await store.deleteDocument('7', 'doc-hapus');
        mock.timers.reset();

        assert.ok(requests.includes('DELETE /api/programs/7/documents/doc-hapus'), requests.join('\n'));
        assert.deepEqual(store.getProgramById('7').documents, []);
        assert.deepEqual(JSON.parse(storage.get('scm_deleted_doc_identifiers_v4')), ['doc-hapus|uploads/documents/doc_1.pdf']);
    });
});
