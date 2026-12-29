<template>
  <div class="space-y-4">
    <!-- Page Header -->
    <div class="mb-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
      <div>
        <h1 class="page-title text-neutral-900 dark:text-slate-100">
          Manajemen User
        </h1>
        <p class="text-neutral-600 dark:text-slate-400 mt-0.5 sm:mt-1">
          Kelola akses personel divisi SCM dan Tim Pajak
        </p>
      </div>

      <!-- Tambah User dan pengaturan akses -->
      <div class="flex flex-col items-center gap-2.5 w-full sm:w-auto sm:flex-row">
        <router-link
          to="/permissions"
          class="kumo-action kumo-action-lg w-full sm:w-auto"
        >
          <PhShieldCheck aria-hidden="true" class="size-4" /><span>Atur Hak Akses Role</span>
        </router-link>

        <button
          type="button"
          class="btn-add w-full sm:w-auto"
          @click="openAddModal"
        >
          <PhPlus aria-hidden="true" class="size-4" /><span>Tambah User</span>
        </button>
      </div>
    </div>

    <!-- Filter Tabs & Stats -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200 dark:border-slate-800 text-xs">
      <div class="flex gap-4 sm:gap-6 overflow-x-auto text-ui -mb-px no-scrollbar">
        <button
          type="button"
          class="pb-2 border-b-2 font-medium transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap"
          :class="activeFilter === 'all' ? 'border-slate-900 text-neutral-900 dark:border-slate-100 dark:text-slate-100' : 'border-transparent text-neutral-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
          @click="setActiveFilter('all')"
        >
          <span>Semua User</span>
          <span class="px-1.5 py-0.5 rounded text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
            {{ allUsers.length }}
          </span>
        </button>

        <button
          type="button"
          class="pb-2 border-b-2 font-medium transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap"
          :class="activeFilter === 'pending' ? 'border-slate-900 text-neutral-900 dark:border-slate-100 dark:text-slate-100' : 'border-transparent text-neutral-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
          @click="setActiveFilter('pending')"
        >
          <span>Menunggu ACC</span>
          <span
            class="px-1.5 py-0.5 rounded text-xs font-medium"
            :class="pendingUsers.length > 0 ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'"
          >
            {{ pendingUsers.length }}
          </span>
        </button>

        <button
          type="button"
          class="pb-2 border-b-2 font-medium transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap"
          :class="activeFilter === 'approved' ? 'border-slate-900 text-neutral-900 dark:border-slate-100 dark:text-slate-100' : 'border-transparent text-neutral-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
          @click="setActiveFilter('approved')"
        >
          <span>Aktif</span>
          <span class="px-1.5 py-0.5 rounded text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
            {{ approvedUsers.length }}
          </span>
        </button>
      </div>

      <!-- Search Input -->
      <div class="relative mb-2 w-full sm:w-72">
        <PhMagnifyingGlass class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-500 dark:text-slate-400" aria-hidden="true" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari nama, email, atau no. WA..."
          class="data-control toolbar-control w-full pl-9 pr-3 placeholder:text-neutral-500 dark:placeholder:text-slate-400"
        />
      </div>
    </div>

    <!-- Desktop Users Table (hidden md:block) -->
    <div class="hidden md:block bg-white dark:bg-[#111827] rounded-xl border border-neutral-200 dark:border-slate-800 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table user-table">
          <thead>
            <tr class="whitespace-nowrap">
              <th>Nama</th>
              <th>Email</th>
              <th>No. WhatsApp</th>
              <th>Peran</th>
              <th>Dibuat</th>
              <th>Status</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="user in filteredList"
              :key="user.id"
            >
              <td class="min-w-28 wrap-anywhere">{{ user.name }}</td>

              <td class="min-w-36 wrap-anywhere">{{ user.email }}</td>

              <!-- NO. WHATSAPP -->
              <td class="whitespace-nowrap">
                {{ user.phone || '-' }}
              </td>

              <td>{{ user.role }}</td>

              <!-- DIBUAT -->
              <td class="whitespace-nowrap">
                {{ formatDate(user.registered_at) }}
              </td>

              <!-- STATUS -->
              <td class="whitespace-nowrap">
                <span class="status-badge" :class="user.status === 'approved' ? 'status-green' : user.status === 'pending' ? 'status-amber' : 'status-neutral'">
                  <PhCheck v-if="user.status === 'approved'" class="status-check" aria-hidden="true" />
                  {{ user.status === 'approved' ? 'Aktif' : user.status === 'pending' ? 'Menunggu ACC' : 'Nonaktif' }}
                </span>
              </td>

              <!-- AKSI -->
              <td class="text-right">
                <div class="inline-flex flex-wrap justify-end min-w-28 items-center gap-1" v-if="user.email !== 'admin@scm.corp'">
                  <!-- Pending -> ACC -->
                  <button
                    v-if="user.status === 'pending'"
                    type="button"
                    :disabled="processingId === user.id"
                    class="kumo-action kumo-action-sm"
                    @click="handleApprove(user)"
                  >
                    <PhCircleNotch v-if="processingId === user.id" class="size-4 animate-spin" aria-hidden="true" />
                    <span v-else>ACC</span>
                  </button>

                  <!-- Active -> Nonaktifkan -->
                  <button
                    v-else-if="user.status === 'approved'"
                    type="button"
                    :disabled="processingId === user.id"
                    class="kumo-action kumo-action-sm"
                    @click="handleReject(user)"
                  >
                    Nonaktifkan
                  </button>

                  <!-- Inactive -> Aktifkan -->
                  <button
                    v-else
                    type="button"
                    :disabled="processingId === user.id"
                    class="kumo-action kumo-action-sm"
                    @click="handleApprove(user)"
                  >
                    Aktifkan
                  </button>

                  <button
                    type="button"
                    :disabled="processingId === user.id"
                    class="row-action disabled:opacity-50"
                    @click="openEditModal(user)"
                    title="Ubah Pengguna"
                    :aria-label="'Ubah ' + user.name"
                  >
                    <PhNotePencil aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    :disabled="processingId === user.id"
                    class="row-action row-action-danger disabled:opacity-50"
                    @click="promptDelete(user)"
                    title="Hapus Akun"
                    :aria-label="'Hapus akun ' + user.name"
                  >
                    <PhTrash aria-hidden="true" />
                  </button>
                </div>
                <span v-else class="text-slate-400">
                  Super Admin
                </span>
              </td>
            </tr>

            <!-- Empty State Desktop -->
            <tr v-if="filteredList.length === 0">
              <td colspan="7" class="text-center">
                <p class="table-meta">Tidak ada data pengguna yang sesuai.</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Mobile Cards View (block md:hidden) -->
    <div class="block md:hidden space-y-3">
      <div
        v-for="user in filteredList"
        :key="user.id"
        class="bg-white dark:bg-[#111827] rounded-xl border border-neutral-200 dark:border-slate-800 p-3.5 sm:p-4 space-y-3 transition-colors"
      >
        <!-- Card Top: Name, Role & Status -->
        <div class="flex items-start justify-between gap-2.5">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="min-w-0">
              <h3 class="font-semibold text-sm text-neutral-900 dark:text-slate-100 wrap-anywhere leading-tight">
                {{ user.name }}
              </h3>
              <div class="flex items-center gap-1.5 mt-0.5">
                <span class="px-2 py-0.5 rounded text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-neutral-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                  {{ user.role }}
                </span>
              </div>
            </div>
          </div>

          <!-- Status Badge -->
          <span class="status-badge shrink-0" :class="user.status === 'approved' ? 'status-green' : user.status === 'pending' ? 'status-amber' : 'status-neutral'">
            <PhCheck v-if="user.status === 'approved'" class="status-check" aria-hidden="true" />
            <span>{{ user.status === 'approved' ? 'Aktif' : user.status === 'pending' ? 'Menunggu' : 'Nonaktif' }}</span>
          </span>
        </div>

        <!-- Card Middle: Contact & Info -->
        <div class="rounded-lg p-2.5 space-y-1.5 text-xs text-slate-600 dark:text-slate-400 border border-neutral-200 dark:border-slate-800">
          <div class="flex items-center gap-2 wrap-anywhere">
            <span class="text-xs wrap-anywhere select-all text-slate-700 dark:text-slate-300">{{ user.email }}</span>
          </div>

          <div v-if="user.phone" class="flex items-center gap-2 wrap-anywhere">
            <span class="text-xs text-slate-700 dark:text-slate-300">{{ user.phone }}</span>
          </div>

          <div class="flex items-center gap-2 text-slate-400 dark:text-slate-500 text-xs">
            <span>Terdaftar: {{ formatDate(user.registered_at) }}</span>
          </div>
        </div>

        <!-- Card Bottom: Action Buttons -->
        <div class="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
          <div v-if="user.email === 'admin@scm.corp'">
            <span class="text-xs text-slate-400 font-medium">
              Super Admin Sistem
            </span>
          </div>

          <template v-else>
            <!-- Action Buttons (left aligned: Edit & Delete) -->
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                :disabled="processingId === user.id"
                class="kumo-action kumo-action-sm"
                @click="openEditModal(user)"
                title="Ubah Pengguna"
              >
                <span>Ubah</span>
              </button>

              <button
                type="button"
                :disabled="processingId === user.id"
                class="kumo-action kumo-action-sm kumo-delete"
                @click="promptDelete(user)"
                title="Hapus Akun"
              >
                <span>Hapus</span>
              </button>
            </div>

            <div class="flex items-center gap-1.5">
              <!-- Pending -> ACC -->
              <button
                v-if="user.status === 'pending'"
                type="button"
                :disabled="processingId === user.id"
                class="kumo-action kumo-action-sm"
                @click="handleApprove(user)"
              >
                <PhCircleNotch v-if="processingId === user.id" class="size-4 animate-spin" aria-hidden="true" />
                <span>ACC Akun</span>
              </button>

              <!-- Active -> Nonaktifkan -->
              <button
                v-else-if="user.status === 'approved'"
                type="button"
                :disabled="processingId === user.id"
                class="kumo-action kumo-action-sm"
                @click="handleReject(user)"
              >
                Nonaktifkan
              </button>

              <!-- Inactive -> Aktifkan -->
              <button
                v-else
                type="button"
                :disabled="processingId === user.id"
                class="kumo-action kumo-action-sm"
                @click="handleApprove(user)"
              >
                <span>Aktifkan</span>
              </button>
            </div>
          </template>
        </div>
      </div>

      <!-- Empty State Mobile -->
      <div
        v-if="filteredList.length === 0"
        class="bg-white dark:bg-[#111827] rounded-xl border border-neutral-200 dark:border-slate-800 p-8 text-center text-slate-400 dark:text-slate-500"
      >
        <p class="font-medium text-slate-600 dark:text-slate-300 text-xs">Tidak ada data pengguna yang sesuai.</p>
      </div>
    </div>

    <!-- Modal: + Tambah User Baru -->
    <Teleport to="body">
      <div
        v-if="isAddModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-900/40 dark:bg-black/70 backdrop-blur-[2px]"
        @click.self="isAddModalOpen = false"
      >
        <div class="kumo-dialog flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden">
          <!-- Modal Header -->
          <div class="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3.5 dark:border-slate-700">
            <div>
              <h3 class="text-base font-semibold tracking-tight">
                Tambah User Baru
              </h3>
              <p class="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
                Tambahkan personel internal untuk mengakses arsip.
              </p>
            </div>
            <button
              type="button"
              class="kumo-action kumo-ghost -mr-1 size-8 px-0"
              @click="isAddModalOpen = false"
            >
              <PhX class="size-4" aria-hidden="true" /><span class="sr-only">Tutup</span>
            </button>
          </div>

          <!-- Form Body -->
          <form @submit.prevent="submitAddUser" class="min-h-0 space-y-3.5 overflow-y-auto overscroll-contain px-5 pt-5 text-sm">
            <KumoNotice v-if="addError" type="error">{{ addError }}</KumoNotice>

            <div class="space-y-1">
              <label class="block">
                Nama Lengkap <span class="text-red-500">*</span>
              </label>
              <input
                v-model="addForm.name"
                type="text"
                placeholder="Contoh: Budi Santoso"
                required
                class="data-control h-9 w-full"
              />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="space-y-1">
                <label class="block">
                  Email <span class="text-red-500">*</span>
                </label>
                <input
                  v-model="addForm.email"
                  type="email"
                  placeholder="nama@perusahaan.com"
                  required
                  class="data-control h-9 w-full"
                />
              </div>

              <div class="space-y-1">
                <label class="block">
                  Nomor WhatsApp
                </label>
                <input
                  v-model="addForm.phone"
                  type="text"
                  placeholder="081234567890"
                  class="data-control h-9 w-full"
                />
              </div>
            </div>

            <div class="space-y-1">
              <label class="block">
                Peran / Role <span class="text-red-500">*</span>
              </label>
              <KumoSelect v-model="addForm.role" label="Peran / Role" :options="userRoles" required class="h-9 w-full" />
            </div>

            <div class="space-y-1">
              <label class="block">
                Kata Sandi <span class="text-red-500">*</span>
              </label>
              <input
                v-model="addForm.password"
                type="password"
                placeholder="Minimal 6 karakter"
                required
                minlength="6"
                class="data-control h-9 w-full"
              />
            </div>

            <!-- Footer Buttons -->
            <div class="kumo-dialog-actions -mx-5">
              <button
                type="button"
                class="kumo-action kumo-action-lg"
                @click="isAddModalOpen = false"
              >
                Batal
              </button>

              <button
                type="submit"
                class="btn-save"
                :disabled="isSubmitting"
              >
                <PhCircleNotch v-if="isSubmitting" class="size-4 animate-spin" aria-hidden="true" />
                <span v-else>Simpan & Buat Akun</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Modal: Ubah User -->
    <Teleport to="body">
      <div
        v-if="isEditModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-900/40 dark:bg-black/70 backdrop-blur-[2px]"
        @click.self="isEditModalOpen = false"
      >
        <div class="kumo-dialog flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden">
          <!-- Modal Header -->
          <div class="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3.5 dark:border-slate-700">
            <div>
              <h3 class="text-base font-semibold tracking-tight">
                Ubah Data Pengguna
              </h3>
              <p class="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
                Perbarui informasi akun, hak akses, dan status pengguna
              </p>
            </div>
            <button
              type="button"
              class="kumo-action kumo-ghost -mr-1 size-8 px-0"
              @click="isEditModalOpen = false"
            >
              <PhX class="size-4" aria-hidden="true" /><span class="sr-only">Tutup</span>
            </button>
          </div>

          <!-- Form Body -->
          <form @submit.prevent="submitEditUser" class="min-h-0 space-y-3.5 overflow-y-auto overscroll-contain px-5 pt-5 text-sm">
            <KumoNotice v-if="editError" type="error">{{ editError }}</KumoNotice>

            <div class="space-y-1">
              <label class="block">
                Nama Lengkap <span class="text-red-500">*</span>
              </label>
              <input
                v-model="editForm.name"
                type="text"
                required
                class="data-control h-9 w-full"
              />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="space-y-1">
                <label class="block">
                  Email <span class="text-red-500">*</span>
                </label>
                <input
                  v-model="editForm.email"
                  type="email"
                  required
                  class="data-control h-9 w-full"
                />
              </div>

              <div class="space-y-1">
                <label class="block">
                  Nomor WhatsApp
                </label>
                <input
                  v-model="editForm.phone"
                  type="text"
                  placeholder="081234567890"
                  class="data-control h-9 w-full"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="space-y-1">
                <label class="block">
                  Peran / Role <span class="text-red-500">*</span>
                </label>
                <KumoSelect v-model="editForm.role" label="Peran / Role" :options="userRoles" required class="h-9 w-full" />
              </div>

              <div class="space-y-1">
                <label class="block">
                  Status Akun <span class="text-red-500">*</span>
                </label>
                <KumoSelect v-model="editForm.status" label="Status akun" :options="accountStatuses" required class="h-9 w-full" />
              </div>
            </div>

            <div class="space-y-1">
              <label class="block">
                Ganti Kata Sandi (Opsional)
              </label>
              <input
                v-model="editForm.password"
                type="password"
                placeholder="Kosongkan jika tidak ingin mengubah sandi"
                minlength="6"
                class="data-control h-9 w-full"
              />
            </div>

            <!-- Footer Buttons -->
            <div class="kumo-dialog-actions -mx-5">
              <button
                type="button"
                :disabled="isEditing"
                class="kumo-action kumo-action-lg"
                @click="isEditModalOpen = false"
              >
                Batal
              </button>

              <button
                type="submit"
                class="btn-save"
                :disabled="isEditing"
              >
                <PhCircleNotch v-if="isEditing" class="size-4 animate-spin" aria-hidden="true" />
                <span v-else>Simpan Perubahan</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Custom In-App Confirmation Modal for Delete -->
    <ConfirmDialog v-if="userToDelete" title="Hapus akun pengguna?" close-on-backdrop
      :busy="processingId === userToDelete.id" @cancel="userToDelete = null" @confirm="confirmDelete">
      Apakah Anda yakin ingin menghapus akun <strong>{{ userToDelete.name }}</strong>?
      <template #details>
        <dt>Email</dt><dd>{{ userToDelete.email }}</dd>
        <dt>Peran</dt><dd>{{ userToDelete.role }}</dd>
      </template>
    </ConfirmDialog>
  </div>
</template>

<script setup>
import KumoNotice from '@/components/ui/KumoNotice.vue';
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';
import KumoSelect from '@/components/ui/KumoSelect.vue';
import { PhCheck, PhX, PhCircleNotch, PhMagnifyingGlass, PhPlus, PhShieldCheck } from '@phosphor-icons/vue';
import { ref, computed, reactive, onMounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { PhNotePencil, PhTrash } from '@phosphor-icons/vue';

import { useTaxStore } from '../store/taxStore';

const route = useRoute();
const router = useRouter();
const userRoles = ['Admin SCM', 'Staff Gudang', 'Staff Finance', 'Staff SCM'];
const accountStatuses = [
  { value: 'approved', label: 'Aktif (Approved)' },
  { value: 'pending', label: 'Menunggu ACC (Pending)' },
  { value: 'rejected', label: 'Nonaktif (Rejected)' },
];

const store = useTaxStore();

onMounted(() => {
  const role = store.currentUser.value?.role || '';
  const isAdmin = role === 'Admin SCM' || role.toLowerCase().includes('admin');
  if (!isAdmin) {
    router.replace('/dashboard');
    return;
  }
  store.fetchUsers();
});

const activeFilter = ref('all');

// Synchronize tab filter with route query param (?tab=all|pending|approved)
watch(
  () => route.query.tab,
  (tab) => {
    const value = Array.isArray(tab) ? tab[0] : tab;
    if (value === 'pending') {
      activeFilter.value = 'pending';
    } else if (value === 'approved') {
      activeFilter.value = 'approved';
    } else {
      activeFilter.value = 'all';
    }
  },
  { immediate: true }
);

function setActiveFilter(tab) {
  activeFilter.value = tab;
  router.replace({
    query: {
      ...route.query,
      tab: tab === 'all' ? undefined : tab
    }
  });
}
const searchQuery = ref('');
const processingId = ref(null);
const userToDelete = ref(null);

const isAddModalOpen = ref(false);
const isSubmitting = ref(false);
const addError = ref('');

const addForm = reactive({
  name: '',
  email: '',
  phone: '',
  role: 'Staff Gudang',
  password: ''
});

const isEditModalOpen = ref(false);
const isEditing = ref(false);
const editError = ref('');

const editForm = reactive({
  id: null,
  name: '',
  email: '',
  phone: '',
  role: 'Staff Gudang',
  status: 'approved',
  password: ''
});

const allUsers = computed(() => store.allUsers.value);
const pendingUsers = computed(() => store.pendingUsers.value);
const approvedUsers = computed(() => allUsers.value.filter(u => u.status === 'approved'));

const filteredList = computed(() => {
  let list = allUsers.value;

  if (activeFilter.value === 'pending') {
    list = list.filter(u => u.status === 'pending');
  } else if (activeFilter.value === 'approved') {
    list = list.filter(u => u.status === 'approved');
  }

  const query = searchQuery.value.trim().toLowerCase();
  if (query) {
    list = list.filter(u =>
      (u.name && u.name.toLowerCase().includes(query)) ||
      (u.email && u.email.toLowerCase().includes(query)) ||
      (u.phone && u.phone.includes(query)) ||
      (u.role && u.role.toLowerCase().includes(query))
    );
  }

  return list;
});

function getRoleBadgeClass(role) {
  const r = (role || '').toLowerCase();
  if (r.includes('admin')) {
    return 'bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800';
  }
  if (r.includes('gudang')) {
    return 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800';
  }
  if (r.includes('finance') || r.includes('pajak')) {
    return 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';
  }
  return 'bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800';
}

function formatDate(dateStr) {
  if (!dateStr || dateStr === '-') return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  } catch (e) {
    return dateStr;
  }
}

async function handleApprove(user) {
  if (processingId.value) return;
  processingId.value = user.id;
  try {
    await store.approveUser(user.id);
  } finally {
    processingId.value = null;
  }
}

async function handleReject(user) {
  if (processingId.value) return;
  processingId.value = user.id;
  try {
    await store.rejectUser(user.id);
  } finally {
    processingId.value = null;
  }
}

function promptDelete(user) {
  if (processingId.value) return;
  userToDelete.value = user;
}

async function confirmDelete() {
  if (!userToDelete.value || processingId.value) return;
  const id = userToDelete.value.id;
  processingId.value = id;
  try {
    await store.deleteUser(id);
    userToDelete.value = null;
  } finally {
    processingId.value = null;
  }
}

function openAddModal() {
  addForm.name = '';
  addForm.email = '';
  addForm.phone = '';
  addForm.role = 'Staff Gudang';
  addForm.password = '';
  addError.value = '';
  isAddModalOpen.value = true;
}

async function submitAddUser() {
  if (isSubmitting.value) return;
  isSubmitting.value = true;
  addError.value = '';

  try {
    const res = await store.createUser({ ...addForm });
    if (res.success) {
      isAddModalOpen.value = false;
    } else {
      addError.value = res.message || 'Gagal menambahkan user.';
    }
  } catch (e) {
    addError.value = 'Terjadi kesalahan sistem.';
  } finally {
    isSubmitting.value = false;
  }
}

function openEditModal(user) {
  editForm.id = user.id;
  editForm.name = user.name || '';
  editForm.email = user.email || '';
  editForm.phone = user.phone || '';
  editForm.role = user.role || 'Staff Gudang';
  editForm.status = user.status || 'approved';
  editForm.password = '';
  editError.value = '';
  isEditModalOpen.value = true;
}

async function submitEditUser() {
  if (isEditing.value) return;
  isEditing.value = true;
  editError.value = '';

  try {
    const payload = {
      name: editForm.name,
      email: editForm.email,
      phone: editForm.phone,
      role: editForm.role,
      status: editForm.status
    };
    if (editForm.password && editForm.password.trim().length >= 6) {
      payload.password = editForm.password.trim();
    }
    const res = await store.updateUser(editForm.id, payload);
    if (res.success) {
      isEditModalOpen.value = false;
    } else {
      editError.value = res.message || 'Gagal memperbarui pengguna.';
    }
  } catch (e) {
    editError.value = 'Terjadi kesalahan sistem.';
  } finally {
    isEditing.value = false;
  }
}
</script>
