import { createRouter, createWebHistory } from 'vue-router';
import AppShell from '../components/layout/AppShell.vue';
import DashboardView from '../views/DashboardView.vue';
import ProgramsView from '../views/ProgramsView.vue';
import ProgramDetailView from '../views/ProgramDetailView.vue';
import HistoryView from '../views/HistoryView.vue';
import RolePermissionsView from '../views/RolePermissionsView.vue';
import MasterDataView from '../views/MasterDataView.vue';
import SettingsView from '../views/SettingsView.vue';
import UsersView from '../views/UsersView.vue';
import LoginView from '../views/LoginView.vue';
import { useTaxStore } from '../store/taxStore';
import { resolveAuthRedirect } from '../store/authSession';

const routes = [
    {
        path: '/login',
        name: 'login',
        component: LoginView,
        meta: { title: 'Masuk - Arsip Dokumen Pajak', public: true }
    },
    {
        path: '/register',
        redirect: '/login'
    },
    {
        path: '/',
        redirect: '/login'
    },
    {
        path: '/',
        component: AppShell,
        children: [
            {
                path: 'dashboard',
                name: 'dashboard',
                component: DashboardView,
                meta: { title: 'Dashboard - Arsip Dokumen Pajak' }
            },
            {
                path: 'programs',
                name: 'programs',
                component: ProgramsView,
                meta: { title: 'Arsip Program - Arsip Dokumen Pajak' }
            },
            {
                path: 'programs/:id',
                name: 'program-detail',
                component: ProgramDetailView,
                meta: { title: 'Detail Program - Arsip Dokumen Pajak' }
            },
            {
                path: 'history',
                name: 'history',
                component: HistoryView,
                meta: { title: 'History - Arsip Dokumen Pajak' }
            },
            {
                path: 'users',
                name: 'users',
                component: UsersView,
                meta: { title: 'Manajemen User - Arsip Dokumen Pajak' }
            },
            {
                path: 'permissions',
                name: 'permissions',
                component: RolePermissionsView,
                meta: { title: 'Hak Akses & Role - Arsip Dokumen Pajak' }
            },
            {
                path: 'master-data',
                name: 'master-data',
                component: MasterDataView,
                meta: { title: 'Data Master - Arsip Dokumen Pajak' }
            },
            {
                path: 'settings',
                name: 'settings',
                component: SettingsView,
                meta: { title: 'Pengaturan - Arsip Dokumen Pajak' }
            },
        ]
    },
    {
        path: '/:pathMatch(.*)*',
        redirect: '/login',
    }
];

const router = createRouter({
    history: createWebHistory(),
    routes,
    scrollBehavior() {
        return { top: 0 };
    }
});

router.beforeEach((to, from, next) => {
    if (to.meta.title) {
        document.title = to.meta.title;
    }

    const store = useTaxStore();
    const redirect = resolveAuthRedirect(
        { name: to.name, isPublic: to.meta.public === true },
        {
            loggedIn: store.isLoggedIn.value,
            isAdmin: store.isAdmin.value,
            isLoggingOut: store.isLoggingOut.value,
        }
    );

    if (redirect) {
        return next(redirect);
    }

    next();
});

export default router;
