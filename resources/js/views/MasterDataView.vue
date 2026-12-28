<template>
  <div class="space-y-4 font-sans text-sm select-none">
    <!-- Page Header -->
    <div class="mb-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="page-title text-neutral-900 dark:text-slate-100">
          Data Master
        </h1>
        <p class="text-neutral-600 dark:text-slate-400 mt-0.5">
          Kelola referensi Kategori Program, Brand, Company, Kode Gudang, Supplier, Status Payment, dan Aturan PPN
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="data-control inline-flex shrink-0 cursor-pointer items-center gap-2 hover:bg-neutral-50 dark:hover:bg-slate-800"
          @click="openResetModal"
          title="Reset semua data master ke pengaturan default sistem"
        >
          <PhArrowCounterClockwise aria-hidden="true" class="size-4" /><span>Reset Default</span>
        </button>
      </div>
    </div>

    <!-- Horizontal Tabs Navigation -->
    <div class="border-b border-neutral-200 dark:border-slate-800 overflow-x-auto no-scrollbar">
      <nav class="flex items-center gap-1 -mb-px">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          @click="changeTab(tab.id)"
          class="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap"
          :class="activeTab === tab.id
            ? 'border-blue-600 dark:border-blue-400 text-blue-700 dark:text-blue-300'
            : 'border-transparent text-neutral-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'"
        >
          <span>{{ tab.label }}</span>
          <span
            class="text-xs tabular-nums"
            :class="activeTab === tab.id ? 'text-neutral-600 dark:text-slate-400' : 'text-slate-400 dark:text-slate-500'"
          >
            {{ getTabCount(tab.id) }}
          </span>
        </button>
      </nav>
    </div>

    <!-- Main Card Container -->
    <div class="bg-white dark:bg-[#111827] rounded-xl border border-neutral-200 dark:border-slate-800 overflow-hidden">
      <!-- Toolbar Bar (Title + Search + Action Button) -->
      <div class="px-4 py-3 sm:px-5 border-b border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-neutral-900 dark:text-slate-100">
            {{ currentTabLabel }}
          </h2>
          <p class="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
            <span v-if="activeTab === 'ppn_rules'">
              Pilih tarif PPN tiap kategori: 0% (Non-PPN) atau 11%.
            </span>
            <span v-else-if="searchQuery">
              Menampilkan <strong class="font-medium text-slate-700 dark:text-slate-300">{{ filteredList.length }}</strong> dari total {{ getTabCount(activeTab) }} data
            </span>
            <span v-else>
              Total <strong class="font-medium text-slate-700 dark:text-slate-300">{{ getTabCount(activeTab) }}</strong> referensi terdaftar
            </span>
          </p>
        </div>

        <div class="flex flex-col items-center gap-2 w-full sm:w-auto sm:flex-row">
          <!-- Search Input -->
          <div class="relative w-full sm:w-64">
            <PhMagnifyingGlass class="pointer-events-none absolute top-3 left-3 size-4 text-neutral-500 dark:text-slate-400" aria-hidden="true" />
            <input
              v-model="searchQuery"
              type="text"
              :placeholder="`Cari ${currentTabLabel.toLowerCase()}...`"
              class="data-control w-full pl-9 pr-16 placeholder:text-neutral-500 dark:placeholder:text-slate-400"
            />
            <button
              v-if="searchQuery"
              type="button"
              @click="searchQuery = ''"
              class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-0.5"
            >
              Reset
            </button>
          </div>

          <button
            v-if="activeTab !== 'ppn_rules'"
            type="button"
            class="btn-add w-full sm:w-auto"
            @click="openAddModal"
          >
            <PhPlus aria-hidden="true" class="size-4" /><span>Tambah {{ currentTabLabel }}</span>
          </button>
        </div>
      </div>

      <!-- 1. Daftar nama (Kategori, Brand, Company, Status Payment): grid ringkas, bukan satu baris per item -->
      <ul v-if="isGridTab && filteredList.length" class="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        <li
          v-for="item in filteredList"
          :key="item"
          class="group flex items-center justify-between gap-2 min-h-11 pl-3 pr-1 rounded-lg border border-neutral-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <span class="flex items-center gap-2 min-w-0">
            <span class="truncate text-slate-800 dark:text-slate-200" :title="item">{{ item }}</span>
          </span>
          <span class="flex items-center shrink-0 text-xs text-slate-600 dark:text-slate-300">
            <button
              type="button"
              class="p-1.5 rounded-md hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
              title="Edit"
              @click="openEditModal(activeTab, item)"
            >
              <PhNotePencil class="size-4" aria-hidden="true" /><span class="sr-only">Ubah</span>
            </button>
            <button
              type="button"
              class="p-1.5 rounded-md hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 transition-colors cursor-pointer"
              title="Hapus"
              @click="promptDelete(activeTab, item)"
            >
              <PhTrash class="size-4" aria-hidden="true" /><span class="sr-only">Hapus</span>
            </button>
          </span>
        </li>
      </ul>

      <!-- 2. Kode Gudang -->
      <ul v-else-if="activeTab === 'warehouses' && filteredList.length" class="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        <li
          v-for="w in filteredList"
          :key="w.code"
          class="group flex items-center justify-between gap-2 py-2 pl-3 pr-1 rounded-lg border border-neutral-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div class="min-w-0">
            <p class="font-medium text-neutral-900 dark:text-slate-100 truncate">{{ w.code }}</p>
            <p class="text-xs text-neutral-600 dark:text-slate-400 truncate" :title="w.location ? `${w.name} · ${w.location}` : w.name">
              {{ w.name }}<template v-if="w.location"> · {{ w.location }}</template>
            </p>
          </div>
          <span class="flex items-center shrink-0 text-xs text-slate-600 dark:text-slate-300">
            <button
              type="button"
              class="p-1.5 rounded-md hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
              title="Edit"
              @click="openEditModal('warehouses', w)"
            >
              <PhNotePencil class="size-4" aria-hidden="true" /><span class="sr-only">Ubah</span>
            </button>
            <button
              type="button"
              class="p-1.5 rounded-md hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 transition-colors cursor-pointer"
              title="Hapus"
              @click="promptDelete('warehouses', w)"
            >
              <PhTrash class="size-4" aria-hidden="true" /><span class="sr-only">Hapus</span>
            </button>
          </span>
        </li>
      </ul>

      <!-- 3. Supplier & NPWP -->
      <ul v-else-if="activeTab === 'suppliers' && filteredList.length" class="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        <li
          v-for="s in filteredList"
          :key="s.name"
          class="group flex items-center justify-between gap-2 py-2 pl-3 pr-1 rounded-lg border border-neutral-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div class="min-w-0">
            <p class="font-medium text-neutral-900 dark:text-slate-100 truncate" :title="s.name">{{ s.name }}</p>
            <p class="text-xs text-neutral-600 dark:text-slate-400 truncate tabular-nums">
              {{ s.npwp || 'NPWP belum diisi' }}<template v-if="s.phone"> · {{ s.phone }}</template>
            </p>
          </div>
          <span class="flex items-center shrink-0 text-xs text-slate-600 dark:text-slate-300">
            <button
              type="button"
              class="p-1.5 rounded-md hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
              title="Edit"
              @click="openEditModal('suppliers', s)"
            >
              <PhNotePencil class="size-4" aria-hidden="true" /><span class="sr-only">Ubah</span>
            </button>
            <button
              type="button"
              class="p-1.5 rounded-md hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 transition-colors cursor-pointer"
              title="Hapus"
              @click="promptDelete('suppliers', s)"
            >
              <PhTrash class="size-4" aria-hidden="true" /><span class="sr-only">Hapus</span>
            </button>
          </span>
        </li>
      </ul>

      <!-- 4. Aturan PPN: pilih 0% / 11% langsung per kategori -->
      <ul v-else-if="activeTab === 'ppn_rules'" class="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        <li
          v-for="cat in masterCategoriesForPpn"
          :key="cat"
          class="flex items-center justify-between gap-2 min-h-11 pl-3 pr-1 rounded-lg border border-neutral-200 dark:border-slate-800"
        >
          <span class="truncate text-slate-800 dark:text-slate-200" :title="cat">{{ cat }}</span>
          <div
            class="inline-flex shrink-0 rounded-md border border-neutral-200 dark:border-slate-700 p-0.5"
            :class="{ 'opacity-50': togglingCategory === cat }"
          >
            <button
              v-for="opt in ppnOptions"
              :key="opt.label"
              type="button"
              :disabled="togglingCategory === cat"
              class="px-2 py-0.5 rounded text-xs tabular-nums transition-colors cursor-pointer disabled:cursor-wait"
              :class="isCategoryNonPpn(cat) === opt.nonPpn
                ? 'bg-slate-100 dark:bg-slate-800 text-neutral-900 dark:text-slate-100 font-medium'
                : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'"
              @click="setPpnRate(cat, opt.nonPpn)"
            >
              {{ opt.label }}
            </button>
          </div>
        </li>
      </ul>

      <!-- Empty State -->
      <div v-if="filteredList.length === 0 && activeTab !== 'ppn_rules'" class="py-12 px-4 text-center">
        <p class="font-medium text-slate-700 dark:text-slate-300 text-xs">
          <span v-if="searchQuery">Tidak ditemukan data untuk kata kunci "{{ searchQuery }}"</span>
          <span v-else>Belum ada data {{ currentTabLabel.toLowerCase() }}.</span>
        </p>
        <p class="text-xs text-slate-400 dark:text-slate-500 mt-1">
          <span v-if="searchQuery">Periksa kembali kata kunci pencarian Anda.</span>
          <span v-else>Tambahkan data baru dengan tombol di bawah.</span>
        </p>
        <div class="mt-3.5 flex flex-wrap items-center justify-center gap-2">
          <button
            v-if="searchQuery"
            type="button"
            @click="searchQuery = ''"
            class="px-3.5 py-1.5 rounded-lg border border-neutral-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs transition-colors cursor-pointer"
          >
            Bersihkan Pencarian
          </button>
          <button
            type="button"
            @click="openAddModal"
            class="btn-add"
          >
            <PhPlus aria-hidden="true" class="size-4" /> Tambah {{ currentTabLabel }}
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL: Tambah Data Master -->
    <Teleport to="body">
      <div
        v-if="isAddModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-xs"
        @click.self="isAddModalOpen = false"
      >
        <div class="w-full max-w-md bg-white dark:bg-[#111827] rounded-xl shadow-xl border border-neutral-200 dark:border-slate-800 overflow-hidden flex flex-col">
          <!-- Modal Header -->
          <div class="px-5 py-3.5 border-b border-neutral-200 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-[#111827]">
            <h3 class="text-sm font-semibold text-neutral-900 dark:text-slate-100">
              Tambah {{ currentTabLabel }} Baru
            </h3>
            <button
              type="button"
              class="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              @click="isAddModalOpen = false"
            >
              Tutup
            </button>
          </div>

          <!-- Form Body -->
          <form @submit.prevent="submitAdd" class="p-5 space-y-3.5 text-sm">
            <!-- Form: Kategori -->
            <div v-if="activeTab === 'categories'" class="space-y-1">
              <label class="block font-medium text-slate-700 dark:text-slate-300">
                Nama Kategori Program <span class="text-red-500">*</span>
              </label>
              <input
                v-model="addForm.name"
                type="text"
                placeholder="Contoh: Digital Promo"
                required
                autofocus
                class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
              />
            </div>

            <!-- Form: Brand -->
            <div v-if="activeTab === 'brands'" class="space-y-1">
              <label class="block font-medium text-slate-700 dark:text-slate-300">
                Nama Brand <span class="text-red-500">*</span>
              </label>
              <input
                v-model="addForm.name"
                type="text"
                placeholder="Contoh: SCM"
                required
                autofocus
                class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
              />
            </div>

            <!-- Form: Company Name -->
            <div v-if="activeTab === 'companies'" class="space-y-1">
              <label class="block font-medium text-slate-700 dark:text-slate-300">
                Nama Perusahaan (Company Name) <span class="text-red-500">*</span>
              </label>
              <input
                v-model="addForm.name"
                type="text"
                placeholder="Contoh: PT SCM Nusantara"
                required
                autofocus
                class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
              />
            </div>

            <!-- Form: Payment Status -->
            <div v-if="activeTab === 'payment_statuses'" class="space-y-1">
              <label class="block font-medium text-slate-700 dark:text-slate-300">
                Nama Status Payment <span class="text-red-500">*</span>
              </label>
              <input
                v-model="addForm.name"
                type="text"
                placeholder="Contoh: Waiting Payment, Tempo 30 Hari, Paid (Lunas)"
                required
                autofocus
                class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
              />
            </div>

            <!-- Form: Warehouse -->
            <div v-if="activeTab === 'warehouses'" class="space-y-3">
              <div class="space-y-1">
                <label class="block font-medium text-slate-700 dark:text-slate-300">
                  Kode Gudang <span class="text-red-500">*</span>
                </label>
                <input
                  v-model="addForm.code"
                  type="text"
                  placeholder="Contoh: GDG-JKT-03"
                  required
                  autofocus
                  class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden uppercase"
                />
              </div>

              <div class="space-y-1">
                <label class="block font-medium text-slate-700 dark:text-slate-300">
                  Nama Gudang <span class="text-red-500">*</span>
                </label>
                <input
                  v-model="addForm.name"
                  type="text"
                  placeholder="Contoh: Gudang Daan Mogot"
                  required
                  class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
                />
              </div>

              <div class="space-y-1">
                <label class="block font-medium text-slate-700 dark:text-slate-300">
                  Lokasi / Kota
                </label>
                <input
                  v-model="addForm.location"
                  type="text"
                  placeholder="Contoh: Jakarta Barat"
                  class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
                />
              </div>
            </div>

            <!-- Form: Supplier -->
            <div v-if="activeTab === 'suppliers'" class="space-y-3">
              <div class="space-y-1">
                <label class="block font-medium text-slate-700 dark:text-slate-300">
                  Nama Supplier <span class="text-red-500">*</span>
                </label>
                <input
                  v-model="addForm.name"
                  type="text"
                  placeholder="Contoh: PT Unilever Indonesia Tbk"
                  required
                  autofocus
                  class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
                />
              </div>

              <div class="space-y-1">
                <label class="block font-medium text-slate-700 dark:text-slate-300">
                  NPWP Supplier
                </label>
                <input
                  v-model="addForm.npwp"
                  type="text"
                  placeholder="01.234.567.8-901.000"
                  class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
                />
              </div>

              <div class="space-y-1">
                <label class="block font-medium text-slate-700 dark:text-slate-300">
                  Nomor Telepon / Kontak
                </label>
                <input
                  v-model="addForm.phone"
                  type="text"
                  placeholder="Contoh: 021-52995299"
                  class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
                />
              </div>
            </div>

            <!-- Footer Buttons -->
            <div class="pt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                class="px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                @click="isAddModalOpen = false"
              >
                Batal
              </button>
              <button
                type="submit"
                class="btn-save"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- MODAL: Edit Data Master -->
    <Teleport to="body">
      <div
        v-if="isEditModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-xs"
        @click.self="isEditModalOpen = false"
      >
        <div class="w-full max-w-md bg-white dark:bg-[#111827] rounded-xl shadow-xl border border-neutral-200 dark:border-slate-800 overflow-hidden flex flex-col">
          <!-- Modal Header -->
          <div class="px-5 py-3.5 border-b border-neutral-200 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-[#111827]">
            <h3 class="text-sm font-semibold text-neutral-900 dark:text-slate-100">
              Edit {{ currentTabLabel }}
            </h3>
            <button
              type="button"
              class="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              @click="isEditModalOpen = false"
            >
              Tutup
            </button>
          </div>

          <!-- Form Body -->
          <form @submit.prevent="submitEdit" class="p-5 space-y-3.5 text-sm">
            <!-- Edit: Single String (Category, Brand, Company, Payment Status) -->
            <div v-if="isGridTab" class="space-y-1">
              <label class="block font-medium text-slate-700 dark:text-slate-300">
                Nama {{ currentTabLabel }} <span class="text-red-500">*</span>
              </label>
              <input
                v-model="editForm.name"
                type="text"
                required
                autofocus
                class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
              />
            </div>

            <!-- Edit: Warehouse -->
            <div v-if="activeTab === 'warehouses'" class="space-y-3">
              <div class="space-y-1">
                <label class="block font-medium text-slate-700 dark:text-slate-300">
                  Kode Gudang <span class="text-red-500">*</span>
                </label>
                <input
                  v-model="editForm.code"
                  type="text"
                  required
                  autofocus
                  class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden uppercase"
                />
              </div>

              <div class="space-y-1">
                <label class="block font-medium text-slate-700 dark:text-slate-300">
                  Nama Gudang <span class="text-red-500">*</span>
                </label>
                <input
                  v-model="editForm.name"
                  type="text"
                  required
                  class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
                />
              </div>

              <div class="space-y-1">
                <label class="block font-medium text-slate-700 dark:text-slate-300">
                  Lokasi / Kota
                </label>
                <input
                  v-model="editForm.location"
                  type="text"
                  class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
                />
              </div>
            </div>

            <!-- Edit: Supplier -->
            <div v-if="activeTab === 'suppliers'" class="space-y-3">
              <div class="space-y-1">
                <label class="block font-medium text-slate-700 dark:text-slate-300">
                  Nama Supplier <span class="text-red-500">*</span>
                </label>
                <input
                  v-model="editForm.name"
                  type="text"
                  required
                  autofocus
                  class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
                />
              </div>

              <div class="space-y-1">
                <label class="block font-medium text-slate-700 dark:text-slate-300">
                  NPWP Supplier
                </label>
                <input
                  v-model="editForm.npwp"
                  type="text"
                  placeholder="01.234.567.8-901.000"
                  class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
                />
              </div>

              <div class="space-y-1">
                <label class="block font-medium text-slate-700 dark:text-slate-300">
                  Nomor Telepon / Kontak
                </label>
                <input
                  v-model="editForm.phone"
                  type="text"
                  placeholder="Contoh: 021-52995299"
                  class="w-full h-8.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-slate-400 focus:outline-hidden"
                />
              </div>
            </div>

            <!-- Footer Buttons -->
            <div class="pt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                class="px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                @click="isEditModalOpen = false"
              >
                Batal
              </button>
              <button
                type="submit"
                class="btn-save"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- MODAL: Konfirmasi Hapus Data Master -->
    <ConfirmDialog v-if="itemToDelete" title="Hapus item data master?" close-on-backdrop
      @cancel="itemToDelete = null" @confirm="confirmDelete">
      Hapus <strong>{{ itemToDelete.label }}</strong> dari referensi {{ currentTabLabel.toLowerCase() }}?
    </ConfirmDialog>

    <!-- MODAL: Konfirmasi Reset Default -->
    <ConfirmDialog v-if="isResetModalOpen" title="Reset ke default sistem?" confirm-label="Ya, Reset" reset
      close-on-backdrop @cancel="isResetModalOpen = false" @confirm="confirmReset">
      Seluruh daftar kategori, brand, company, gudang, supplier, dan status payment akan dikembalikan ke data awal sistem.
    </ConfirmDialog>
  </div>
</template>

<script setup>
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';
import { PhMagnifyingGlass, PhPlus, PhArrowCounterClockwise, PhNotePencil, PhTrash } from '@phosphor-icons/vue';
import { ref, computed, reactive, onMounted } from 'vue';

import { useTaxStore, isNonPpnCategory } from '../store/taxStore';

const store = useTaxStore();

const activeTab = ref('categories');
const searchQuery = ref('');
const isAddModalOpen = ref(false);
const isEditModalOpen = ref(false);
const itemToEdit = ref(null);
const itemToDelete = ref(null);
const isResetModalOpen = ref(false);

const tabs = [
  { id: 'categories', label: 'Kategori Program' },
  { id: 'brands', label: 'Brand' },
  { id: 'companies', label: 'Company Name' },
  { id: 'warehouses', label: 'Kode Gudang' },
  { id: 'suppliers', label: 'Supplier & NPWP' },
  { id: 'payment_statuses', label: 'Status Payment' },
  { id: 'ppn_rules', label: 'Aturan PPN' },
];

const addForm = reactive({
  name: '',
  code: '',
  location: '',
  npwp: '',
  phone: '',
});

const editForm = reactive({
  name: '',
  code: '',
  location: '',
  npwp: '',
  phone: '',
});

const currentTab = computed(() => {
  return tabs.find(t => t.id === activeTab.value) || tabs[0];
});

const currentTabLabel = computed(() => currentTab.value.label);

const isGridTab = computed(() => {
  return (
    activeTab.value === 'categories' ||
    activeTab.value === 'brands' ||
    activeTab.value === 'companies' ||
    activeTab.value === 'payment_statuses'
  );
});

function changeTab(tabId) {
  activeTab.value = tabId;
  searchQuery.value = '';
}

function getTabCount(tabId) {
  const data = store.masterData.value || {};
  if (tabId === 'ppn_rules') {
    return (data.categories || []).length;
  }
  const list = data[tabId] || [];
  return list.length;
}

const filteredList = computed(() => {
  const q = searchQuery.value.toLowerCase().trim();
  const data = store.masterData.value || {};
  const list = data[activeTab.value] || [];

  if (activeTab.value === 'ppn_rules') return [];

  if (!q) return list;

  if (isGridTab.value) {
    return list.filter(item => String(item).toLowerCase().includes(q));
  }

  if (activeTab.value === 'warehouses') {
    return list.filter(w =>
      (w.code || '').toLowerCase().includes(q) ||
      (w.name || '').toLowerCase().includes(q) ||
      (w.location || '').toLowerCase().includes(q)
    );
  }

  if (activeTab.value === 'suppliers') {
    return list.filter(s =>
      (s.name || '').toLowerCase().includes(q) ||
      (s.npwp || '').toLowerCase().includes(q) ||
      (s.phone || '').toLowerCase().includes(q)
    );
  }

  return list;
});

// Computed: semua kategori untuk tabel Aturan PPN (gunakan dari masterData.categories)
const masterCategoriesForPpn = computed(() => {
  const data = store.masterData.value || {};
  const cats = data.categories || [];
  const q = searchQuery.value.toLowerCase().trim();
  if (!q) return cats;
  return cats.filter(c => c.toLowerCase().includes(q));
});

// Cek apakah kategori ini Non-PPN (reactive langsung terhadap store.masterData)
function isCategoryNonPpn(categoryName) {
  const rules = store.masterData.value?.ppn_rules;
  if (Array.isArray(rules)) {
    const cLower = String(categoryName || '').toLowerCase().trim();
    return rules.some(r => r.toLowerCase().trim() === cLower);
  }
  return isNonPpnCategory(categoryName);
}

// State loading per-kategori saat klik toggle
const togglingCategory = ref(null);

const ppnOptions = [
  { label: '0%', nonPpn: true },
  { label: '11%', nonPpn: false },
];

// Pilih tarif langsung; klik pada tarif yang sudah aktif tidak mengubah apa-apa
function setPpnRate(categoryName, nonPpn) {
  if (isCategoryNonPpn(categoryName) !== nonPpn) {
    togglePpnRule(categoryName);
  }
}

// Toggle PPN rule untuk kategori
async function togglePpnRule(categoryName) {
  if (togglingCategory.value) return;
  togglingCategory.value = categoryName;
  try {
    const currentlyNonPpn = isCategoryNonPpn(categoryName);
    await store.setPpnRule(categoryName, !currentlyNonPpn);
  } finally {
    togglingCategory.value = null;
  }
}

function openAddModal() {
  addForm.name = '';
  addForm.code = '';
  addForm.location = '';
  addForm.npwp = '';
  addForm.phone = '';
  isAddModalOpen.value = true;
}

async function submitAdd() {
  let itemPayload = null;

  if (isGridTab.value) {
    itemPayload = addForm.name.trim();
  } else if (activeTab.value === 'warehouses') {
    itemPayload = {
      code: addForm.code.trim().toUpperCase(),
      name: addForm.name.trim(),
      location: addForm.location.trim(),
    };
  } else if (activeTab.value === 'suppliers') {
    itemPayload = {
      name: addForm.name.trim(),
      npwp: addForm.npwp.trim(),
      phone: addForm.phone.trim(),
    };
  }

  if (itemPayload) {
    const res = await store.addMasterItem(activeTab.value, itemPayload);
    if (res && res.success !== false) {
      isAddModalOpen.value = false;
    }
  }
}

function openEditModal(type, item) {
  itemToEdit.value = { type, raw: item };
  if (type === 'warehouses') {
    editForm.code = item.code || '';
    editForm.name = item.name || '';
    editForm.location = item.location || '';
  } else if (type === 'suppliers') {
    editForm.name = item.name || '';
    editForm.npwp = item.npwp || '';
    editForm.phone = item.phone || '';
  } else {
    editForm.name = String(item || '');
  }
  isEditModalOpen.value = true;
}

async function submitEdit() {
  if (!itemToEdit.value) return;
  const type = itemToEdit.value.type;
  let oldValue = null;
  let newPayload = null;

  if (
    type === 'categories' ||
    type === 'brands' ||
    type === 'companies' ||
    type === 'payment_statuses'
  ) {
    oldValue = itemToEdit.value.raw;
    newPayload = editForm.name.trim();
  } else if (type === 'warehouses') {
    oldValue = itemToEdit.value.raw.code;
    newPayload = {
      code: editForm.code.trim().toUpperCase(),
      name: editForm.name.trim(),
      location: editForm.location.trim(),
    };
  } else if (type === 'suppliers') {
    oldValue = itemToEdit.value.raw.name;
    newPayload = {
      name: editForm.name.trim(),
      npwp: editForm.npwp.trim(),
      phone: editForm.phone.trim(),
    };
  }

  if (newPayload) {
    const res = await store.updateMasterItem(type, oldValue, newPayload);
    if (res && res.success !== false) {
      isEditModalOpen.value = false;
      itemToEdit.value = null;
    }
  }
}

function promptDelete(type, item) {
  let val = '';
  let label = '';
  if (type === 'warehouses') {
    val = item.code;
    label = `${item.name} (${item.code})`;
  } else if (type === 'suppliers') {
    val = item.name;
    label = item.name;
  } else {
    val = item;
    label = item;
  }
  itemToDelete.value = { type, value: val, label };
}

async function confirmDelete() {
  if (!itemToDelete.value) return;
  await store.deleteMasterItem(itemToDelete.value.type, itemToDelete.value.value);
  itemToDelete.value = null;
}

function openResetModal() {
  isResetModalOpen.value = true;
}

async function confirmReset() {
  await store.resetMasterData();
  isResetModalOpen.value = false;
}

onMounted(() => {
  store.fetchMasterData();
});
</script>
