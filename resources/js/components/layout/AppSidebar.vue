<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Archive, ChevronRight, Database, History, LayoutDashboard,
  LogOut, Settings, ShieldCheck, Users,
} from '@lucide/vue'

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { useTaxStore } from '../../store/taxStore'

const route = useRoute()
const router = useRouter()
const store = useTaxStore()
const { setOpenMobile } = useSidebar()

// Tutup juga saat pengguna memilih kembali halaman yang sedang aktif.
const removeNavigationHook = router.afterEach(() => setOpenMobile(false))
onUnmounted(removeNavigationHook)

const isAdmin = computed(() => store.isAdmin.value)
const allUsersCount = computed(() => store.allUsers.value.length)
const pendingUsersCount = computed(() => store.pendingUsersCount.value)
const approvedUsersCount = computed(() => store.allUsers.value.filter(u => u.status === 'approved').length)

// State for collapsible Manajemen User submenu (closed by default upon login)
const isUsersSubmenuOpen = ref(false)

watch(
  () => route.path,
  (newPath) => {
    if (newPath.startsWith('/users')) {
      isUsersSubmenuOpen.value = true
    } else {
      isUsersSubmenuOpen.value = false
    }
  },
  { immediate: true }
)

function handleUsersMenuClick() {
  isUsersSubmenuOpen.value = true
  router.push({ name: 'users', query: { tab: 'all' } })
}

async function handleLogout() {
  store.beginLogout()
  if (await store.logout()) {
    await router.replace({ name: 'login' })
  }
}
</script>

<template>
  <Sidebar collapsible="offcanvas">
    <!-- Header: nama aplikasi, sejajar dengan tinggi top bar (h-14) -->
    <SidebarHeader class="h-14 justify-center border-b border-sidebar-border px-4 py-0">
      <div class="px-1 leading-tight">
        <p class="truncate text-sm font-semibold tracking-tight text-sidebar-accent-foreground">Supply Chain Management</p>
        <p class="truncate text-xs text-sidebar-foreground/80">Arsip Dokumen Pajak</p>
      </div>
    </SidebarHeader>

    <!-- Navigation Content -->
    <SidebarContent
      class="pt-1 text-sidebar-accent-foreground
        [&_[data-sidebar=menu]]:gap-0.5
        [&_[data-sidebar=menu-button]]:h-10 [&_[data-sidebar=menu-button]]:gap-3
        [&_[data-sidebar=menu-button]]:rounded-lg [&_[data-sidebar=menu-button]]:px-3
        [&_[data-sidebar=menu-button]>svg]:size-[18px] [&_[data-sidebar=menu-button]>svg]:text-sidebar-foreground/75
        [&_svg]:stroke-[1.5]"
    >
      <SidebarGroup>
        <SidebarGroupLabel class="px-3 text-[11px] font-semibold uppercase tracking-widest text-sidebar-foreground/80">Menu</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                as-child
                :is-active="route.path === '/dashboard'"
              >
                <router-link to="/dashboard">
                  <LayoutDashboard aria-hidden="true" />
                  <span>Dashboard</span>
                </router-link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                as-child
                :is-active="route.path.startsWith('/programs')"
              >
                <router-link to="/programs">
                  <Archive aria-hidden="true" />
                  <span>Arsip Program</span>
                </router-link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                as-child
                :is-active="route.path === '/history'"
              >
                <router-link to="/history">
                  <History aria-hidden="true" />
                  <span>History</span>
                </router-link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <!-- Logout untuk non-admin (tidak punya grup Administrasi) -->
            <SidebarMenuItem v-if="!isAdmin">
              <SidebarMenuButton class="cursor-pointer" @click="handleLogout">
                <LogOut aria-hidden="true" />
                <span>Logout</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      <!-- Group: Administrasi (Visible for Admin) -->
      <SidebarGroup v-if="isAdmin">
        <SidebarGroupLabel class="px-3 text-[11px] font-semibold uppercase tracking-widest text-sidebar-foreground/80">Administrasi</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <!-- Manajemen User (Collapsible Submenu) -->
            <SidebarMenuItem>
              <div
                class="flex items-center rounded-lg hover:bg-sidebar-accent"
                :class="{ 'bg-sidebar-primary': route.path === '/users' }"
              >
                <SidebarMenuButton
                  :is-active="route.path === '/users'"
                  class="cursor-pointer flex-1 min-w-0 hover:bg-transparent data-[active=true]:bg-transparent"
                  @click="handleUsersMenuClick"
                >
                  <Users aria-hidden="true" />
                  <span class="truncate">Manajemen User</span>
                </SidebarMenuButton>
                <div class="flex shrink-0 items-center">
                  <span
                    v-if="pendingUsersCount > 0"
                    class="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950/70 px-1.5 text-xs font-medium text-amber-700 dark:text-amber-300"
                    title="Menunggu ACC"
                  >
                    {{ pendingUsersCount }}
                  </span>
                  <button
                    type="button"
                    class="flex size-10 cursor-pointer items-center justify-center rounded-lg text-sidebar-foreground/75 hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                    :aria-expanded="isUsersSubmenuOpen"
                    aria-label="Buka atau tutup submenu Manajemen User"
                    @click="isUsersSubmenuOpen = !isUsersSubmenuOpen"
                  >
                    <ChevronRight
                      aria-hidden="true"
                      class="size-4 motion-safe:transition-transform"
                      :class="{ 'rotate-90': isUsersSubmenuOpen }"
                    />
                  </button>
                </div>
              </div>

              <SidebarMenuSub v-show="isUsersSubmenuOpen" class="ml-5">
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    as-child
                    size="sm"
                    :is-active="route.path === '/users' && (!route.query.tab || route.query.tab === 'all')"
                  >
                    <router-link :to="{ name: 'users', query: { tab: 'all' } }" class="flex items-center justify-between w-full">
                      <span class="truncate">Semua User</span>
                      <span class="shrink-0 text-xs tabular-nums text-sidebar-foreground/85">{{ allUsersCount }}</span>
                    </router-link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>

                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    as-child
                    size="sm"
                    :is-active="route.path === '/users' && route.query.tab === 'pending'"
                  >
                    <router-link :to="{ name: 'users', query: { tab: 'pending' } }" class="flex items-center justify-between w-full">
                      <span class="truncate">Menunggu ACC</span>
                      <span
                        class="shrink-0 text-xs tabular-nums"
                        :class="pendingUsersCount > 0 ? 'font-medium text-amber-800 dark:text-amber-300' : 'text-sidebar-foreground/85'"
                      >
                        {{ pendingUsersCount }}
                      </span>
                    </router-link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>

                <SidebarMenuSubItem>
                  <SidebarMenuSubButton
                    as-child
                    size="sm"
                    :is-active="route.path === '/users' && route.query.tab === 'approved'"
                  >
                    <router-link :to="{ name: 'users', query: { tab: 'approved' } }" class="flex items-center justify-between w-full">
                      <span class="truncate">User Aktif</span>
                      <span class="shrink-0 text-xs tabular-nums text-sidebar-foreground/85">{{ approvedUsersCount }}</span>
                    </router-link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                as-child
                :is-active="route.path === '/permissions'"
              >
                <router-link to="/permissions">
                  <ShieldCheck aria-hidden="true" />
                  <span>Hak Akses & Role</span>
                </router-link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                as-child
                :is-active="route.path === '/master-data'"
              >
                <router-link to="/master-data">
                  <Database aria-hidden="true" />
                  <span>Data Master</span>
                </router-link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                as-child
                :is-active="route.path === '/settings'"
              >
                <router-link to="/settings">
                  <Settings aria-hidden="true" />
                  <span>Pengaturan</span>
                </router-link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton class="cursor-pointer" @click="handleLogout">
                <LogOut aria-hidden="true" />
                <span>Logout</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>

    <!-- SidebarRail for collapsing & dragging -->
    <SidebarRail />
  </Sidebar>
</template>
