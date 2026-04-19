<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Top Navigation -->
    <nav class="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16">
          <div class="flex items-center gap-4">
            <button
              class="lg:hidden p-2 text-gray-500 hover:text-gray-700 touch-target"
              @click="sidebarOpen = true"
            >
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <router-link to="/dashboard" class="flex items-center gap-2">
              <svg class="w-8 h-8 text-primary" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
              <span class="text-xl font-bold text-gray-900 hidden sm:inline">FotoYayuk</span>
            </router-link>
          </div>
          
          <div class="flex items-center gap-4">
            <span class="text-sm text-gray-600 hidden sm:inline">{{ authStore.userEmail }}</span>
            <button
              class="p-2 text-gray-500 hover:text-gray-700 touch-target"
              @click="handleLogout"
              title="Logout"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </nav>

    <!-- Mobile Sidebar Overlay -->
    <Transition
      enter-active-class="transition-opacity duration-300"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-300"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="sidebarOpen"
        class="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
        @click="sidebarOpen = false"
      />
    </Transition>

    <!-- Sidebar -->
    <aside
      :class="[
        'fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transition-transform duration-300 ease-in-out lg:translate-x-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
      ]"
    >
      <div class="flex flex-col h-full">
        <div class="flex items-center justify-between h-16 px-4 border-b border-gray-200 lg:hidden">
          <span class="text-lg font-bold text-gray-900">Menu</span>
          <button
            class="p-2 text-gray-500 hover:text-gray-700 touch-target"
            @click="sidebarOpen = false"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav class="flex-1 p-4 space-y-1 overflow-y-auto">
          <template v-for="item in navigation" :key="item.to">
            <div
              v-if="!item.adminOnly || (authStore.user && authStore.isAdmin)"
              class="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer select-none"
              :class="[
                $route.path === item.to
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-gray-700 hover:bg-gray-100',
              ]"
              @click="handleNavClick(item.to)"
            >
              <component :is="item.icon" class="w-5 h-5 flex-shrink-0 pointer-events-none" />
              <span class="whitespace-nowrap">{{ item.label }}</span>
            </div>
          </template>
        </nav>

        <!-- User Info Footer -->
        <div
          class="p-4 border-t border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors"
          @click="router.push('/dashboard/profile')"
        >
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-medium">
              {{ authStore.userEmail?.charAt(0).toUpperCase() }}
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium text-gray-900 truncate">{{ authStore.userEmail }}</p>
              <p class="text-xs text-gray-500 capitalize">{{ authStore.userRole }}</p>
            </div>
            <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="lg:ml-64">
      <div class="page-container safe-area-bottom">
        <router-view />
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import {
  HomeIcon,
  PhotoIcon,
  CloudArrowUpIcon,
  UsersIcon,
  UserCircleIcon,
  Cog6ToothIcon,
  ChartBarIcon,
  ComputerDesktopIcon,
} from '@heroicons/vue/24/outline';

const router = useRouter();
const authStore = useAuthStore();
const sidebarOpen = ref(false);

const navigation = [
  { to: '/dashboard', label: 'Dashboard', icon: HomeIcon, adminOnly: false },
  { to: '/dashboard/events', label: 'Events', icon: PhotoIcon, adminOnly: false },
  { to: '/dashboard/events/upload', label: 'Upload', icon: CloudArrowUpIcon, adminOnly: false },
  { to: '/dashboard/users', label: 'Users', icon: UsersIcon, adminOnly: true },
  { to: '/dashboard/statistics', label: 'Statistics', icon: ChartBarIcon, adminOnly: true },
  { to: '/dashboard/docker-logs', label: 'Docker Logs', icon: ComputerDesktopIcon, adminOnly: true },
  { to: '/dashboard/settings', label: 'Settings', icon: Cog6ToothIcon, adminOnly: true },
  { to: '/dashboard/profile', label: 'Profile', icon: UserCircleIcon, adminOnly: false },
];

const handleNavClick = (to) => {
  // Navigate to the route
  router.push(to);
  
  // Close sidebar on mobile after navigation
  if (window.innerWidth < 1024) {
    sidebarOpen.value = false;
  }
};

const handleLogout = () => {
  authStore.logout();
  router.push('/login');
};
</script>
