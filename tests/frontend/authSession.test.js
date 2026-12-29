import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { apiFetch, resolveAuthRedirect } from '../../resources/js/store/authSession.js';

describe('sesi Laravel', () => {
    it('memakai token CSRF terkini dan tidak menetapkan content-type unggahan', async t => {
        globalThis.document = { cookie: 'lang=id; XSRF-TOKEN=abc%3D' };
        t.after(() => { delete globalThis.document; });
        const send = t.mock.method(globalThis, 'fetch', async () => new Response('{}'));
        await apiFetch('/api/programs', { method: 'POST', body: new FormData() });
        document.cookie = 'XSRF-TOKEN=baru';
        await apiFetch('/api/programs/1', { method: 'PUT' });
        const [first, second] = send.mock.calls.map(c => c.arguments[1]);
        assert.equal(first.headers.get('X-XSRF-TOKEN'), 'abc=');
        assert.equal(first.headers.has('Content-Type'), false);
        assert.equal(second.headers.get('X-XSRF-TOKEN'), 'baru');
        assert.equal(second.credentials, 'same-origin');
    });

    it('tidak memakai akun admin lokal bila verifikasi server gagal', async t => {
        const values = new Map([['scm_taxvault_user_v2', JSON.stringify({ role: 'Admin SCM', status: 'approved' })]]);
        globalThis.localStorage = { getItem: key => values.get(key), removeItem: key => values.delete(key) };
        const { useTaxStore } = await import('../../resources/js/store/taxStore.js');
        const store = useTaxStore();
        t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline'); });
        await store.restoreSession();
        assert.equal(store.isLoggedIn.value, false);
        assert.equal(store.canEditProgram.value, false);
        assert.equal((await store.validatePasswordCredentials('admin@scm.corp', 'password123')).success, false);
        assert.equal((await store.sendOtp('081234567890')).success, false);
        assert.equal((await store.verifyOtp('123456')).success, false);
        assert.equal(store.isLoggedIn.value, false);
    });

    it('memuat izin finance dari sesi dan tidak menerapkan edit yang ditolak', async t => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { useTaxStore } = await import('../../resources/js/store/taxStore.js');
        const store = useTaxStore();
        const responses = {
            '/api/auth/me': { user: { role: 'Staff Finance', status: 'approved' } },
            '/api/auth/permissions': { permissions: { 'Staff Finance': { view_programs: true, edit_finance: true } } },
            '/api/programs': { programs: [{ id: '1', title: 'Semula', invoice_no: 'INV1' }] },
            '/api/master-data': { data: {} },
        };
        let update;
        t.mock.method(globalThis, 'fetch', async (url, options) => {
            if (options.method === 'PUT') {
                update = options;
                return Response.json({ success: false }, { status: 403 });
            }
            return Response.json({ success: true, ...responses[url] });
        });
        await store.restoreSession();
        assert.equal(store.canEditPurchase.value, false);
        assert.equal(store.canEditFinance.value, true);
        const result = await store.updateProgram('1', { program_name: 'Baru', invoice_number: 'INV2' });
        assert.equal(result.success, false);
        assert.equal(update.headers.has('X-User-Role'), false);
        assert.equal(JSON.parse(update.body).program_name, undefined);
        assert.equal(JSON.parse(update.body).invoice_no, 'INV2');
        assert.equal(store.getProgramById('1').invoice_number, 'INV1');
        await store.updateProgram('1', { payment_status: 'PAID' });
        assert.deepEqual(JSON.parse(update.body), { payment_status: 'PAID' });
        await store.updateProgram('1', { dpp: 100000, ppn: 11000 });
        assert.equal(JSON.parse(update.body).total_amount, 111000);
        await store.logout();
        assert.equal(store.isLoggedIn.value, false);
        assert.equal(store.programs.value.length, 0);
    });
});

describe('resolveAuthRedirect', () => {
    it('sends guests from protected pages to login', () => {
        assert.deepEqual(
            resolveAuthRedirect({ name: 'dashboard', isPublic: false }, { loggedIn: false, isAdmin: false }),
            { name: 'login' }
        );
        assert.deepEqual(
            resolveAuthRedirect({ name: 'programs', isPublic: false }, { loggedIn: false, isAdmin: false }),
            { name: 'login' }
        );
    });

    it('allows guests to stay on login and register', () => {
        assert.equal(
            resolveAuthRedirect({ name: 'login', isPublic: true }, { loggedIn: false, isAdmin: false }),
            null
        );
        assert.equal(
            resolveAuthRedirect({ name: 'register', isPublic: true }, { loggedIn: false, isAdmin: false }),
            null
        );
    });

    it('allows navigating to login while a logout is in progress', () => {
        assert.equal(
            resolveAuthRedirect(
                { name: 'login', isPublic: true },
                { loggedIn: true, isAdmin: true, isLoggingOut: true }
            ),
            null
        );
    });

    it('allows navigating to login and register even when logged in without auto-redirect', () => {
        assert.equal(
            resolveAuthRedirect({ name: 'login', isPublic: true }, { loggedIn: true, isAdmin: true }),
            null
        );
        assert.equal(
            resolveAuthRedirect({ name: 'register', isPublic: true }, { loggedIn: true, isAdmin: true }),
            null
        );
    });

    it('keeps non-admin users off users and settings pages', () => {
        assert.deepEqual(
            resolveAuthRedirect({ name: 'users', isPublic: false }, { loggedIn: true, isAdmin: false }),
            { path: '/dashboard' }
        );
        assert.deepEqual(
            resolveAuthRedirect({ name: 'settings', isPublic: false }, { loggedIn: true, isAdmin: false }),
            { path: '/dashboard' }
        );
    });

    it('allows authenticated users through protected pages', () => {
        assert.equal(
            resolveAuthRedirect({ name: 'dashboard', isPublic: false }, { loggedIn: true, isAdmin: false }),
            null
        );
        assert.equal(
            resolveAuthRedirect({ name: 'users', isPublic: false }, { loggedIn: true, isAdmin: true }),
            null
        );
    });
});
