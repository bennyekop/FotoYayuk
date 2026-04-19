import { defineStore } from 'pinia';
import { authService } from '@/services/auth.service';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: null,
    initialized: false,
  }),

  getters: {
    isAuthenticated: (state) => !!state.token,
    isAdmin: (state) => state.user?.role === 'ADMIN',
    isPhotographer: (state) => state.user?.role === 'PHOTOGRAPHER',
    userEmail: (state) => state.user?.email,
    userRole: (state) => state.user?.role,
  },

  actions: {
    async initialize() {
      if (this.initialized) return;
      
      const token = localStorage.getItem('token');
      const userStr = localStorage.getItem('user');
      
      if (token && userStr) {
        this.token = token;
        this.user = JSON.parse(userStr);
      }
      
      this.initialized = true;
    },

    async login(email, password) {
      const { token, user } = await authService.login(email, password);
      this.token = token;
      this.user = user;
      return user;
    },

    logout() {
      authService.logout();
      this.token = null;
      this.user = null;
    },

    setUser(user) {
      this.user = user;
      localStorage.setItem('user', JSON.stringify(user));
    },
  },
});
