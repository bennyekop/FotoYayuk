import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';

// Layout components
const DashboardLayout = () => import('@/components/dashboard/DashboardLayout.vue');

// Auth views
const LoginView = () => import('@/views/LoginView.vue');

// Dashboard views
const DashboardHome = () => import('@/views/DashboardHomeView.vue');
const EventsView = () => import('@/views/EventsView.vue');
const EventDetailView = () => import('@/views/EventDetailView.vue');
const EventEditorView = () => import('@/views/EventEditorView.vue');
const UploadView = () => import('@/views/UploadView.vue');
const UsersView = () => import('@/views/UsersView.vue');
const ProfileView = () => import('@/views/ProfileView.vue');
const SettingsView = () => import('@/views/SettingsView.vue');
const StatisticsView = () => import('@/views/StatisticsView.vue');
const DockerLogsView = () => import('@/views/DockerLogsView.vue');

// Public views
const EventLandingView = () => import('@/views/EventLandingView.vue');
const FaceScanView = () => import('@/views/FaceScanView.vue');
const GalleryView = () => import('@/views/GalleryView.vue');

const routes = [
  // Auth routes
  {
    path: '/login',
    name: 'Login',
    component: LoginView,
    meta: { requiresGuest: true },
  },

  // Dashboard routes (protected)
  {
    path: '/dashboard',
    component: DashboardLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: DashboardHome,
      },
      {
        path: 'events',
        name: 'Events',
        component: EventsView,
      },
      {
        path: 'events/:id',
        name: 'EventDetail',
        component: EventDetailView,
      },
      {
        path: 'events/:id/edit',
        name: 'EventEditor',
        component: EventEditorView,
      },
      {
        path: 'events/:id/upload',
        name: 'Upload',
        component: UploadView,
      },
      {
        path: 'events/upload',
        name: 'UploadGlobal',
        component: UploadView,
      },
      {
        path: 'users',
        name: 'Users',
        component: UsersView,
        meta: { requiresAdmin: true },
      },
      {
        path: 'profile',
        name: 'Profile',
        component: ProfileView,
      },
      {
        path: 'settings',
        name: 'Settings',
        component: SettingsView,
        meta: { requiresAdmin: true },
      },
      {
        path: 'statistics',
        name: 'Statistics',
        component: StatisticsView,
        meta: { requiresAdmin: true },
      },
      {
        path: 'docker-logs',
        name: 'Docker Logs',
        component: DockerLogsView,
        meta: { requiresAdmin: true },
      },
    ],
  },

  // Public event routes
  {
    path: '/:slug',
    name: 'EventLanding',
    component: EventLandingView,
  },
  {
    path: '/:slug/scan',
    name: 'FaceScan',
    component: FaceScanView,
  },
  {
    path: '/:slug/gallery',
    name: 'Gallery',
    component: GalleryView,
  },

  // Redirect root to dashboard or first event
  {
    path: '/',
    redirect: '/dashboard',
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    return { top: 0 };
  },
});

// Navigation guards
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore();

  // Initialize auth state
  await authStore.initialize();

  const requiresAuth = to.meta.requiresAuth;
  const requiresGuest = to.meta.requiresGuest;
  const requiresAdmin = to.meta.requiresAdmin;

  if (requiresAuth && !authStore.isAuthenticated) {
    next('/login');
  } else if (requiresGuest && authStore.isAuthenticated) {
    next('/dashboard');
  } else if (requiresAdmin && !authStore.isAdmin) {
    // Non-admin users trying to access admin pages
    next('/dashboard');
  } else {
    next();
  }
});

export default router;
