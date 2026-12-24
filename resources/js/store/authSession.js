export const USER_STORAGE_KEY = 'scm_taxvault_user_v2';

// Token berubah setelah login/logout, jadi baca cookie terbaru untuk setiap mutasi.
export async function apiFetch(url, options = {}) {
    if (!url.startsWith('/api/')) throw new Error('URL API tidak valid.');
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');
    if (!['GET', 'HEAD'].includes(options.method || 'GET')) {
        const cookie = globalThis.document?.cookie.split('; ').find(value => value.startsWith('XSRF-TOKEN='));
        if (cookie) headers.set('X-XSRF-TOKEN', decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)));
    }
    const response = await fetch(url, { ...options, credentials: 'same-origin', headers });
    const expired = response.status === 401 && !url.startsWith('/api/auth/');
    const inactive = response.status === 403 && (await response.clone().json().catch(() => ({}))).code === 'account_inactive';
    if ((expired || inactive || response.status === 419) && typeof window !== 'undefined') {
        window.dispatchEvent(new Event('scm:session-ended'));
        window.location.replace('/login');
    }
    return response;
}

export function resolveAuthRedirect({ name, isPublic }, { loggedIn, isAdmin, isLoggingOut = false }) {
    if (isLoggingOut && isPublic) {
        return null;
    }

    if (!isPublic && !loggedIn) {
        return { name: 'login' };
    }

    if ((name === 'users' || name === 'settings' || name === 'permissions' || name === 'master-data') && !isAdmin) {
        return { path: '/dashboard' };
    }

    return null;
}
