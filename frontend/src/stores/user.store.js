import { defineStore } from 'pinia';
import { userService } from '@/services/user.service';

export const useUserStore = defineStore('user', {
  state: () => ({
    users: [],
    currentUser: null,
    loading: false,
    error: null,
    pagination: {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    },
  }),

  getters: {
    adminUsers: (state) => state.users.filter(u => u.role === 'ADMIN'),
    photographerUsers: (state) => state.users.filter(u => u.role === 'PHOTOGRAPHER'),
  },

  actions: {
    async fetchUsers(params = {}) {
      this.loading = true;
      this.error = null;

      try {
        const response = await userService.getUsers(params);
        this.users = response.data.users;
        this.pagination = response.data.pagination;
      } catch (error) {
        if (error.response?.status === 403) {
          // User doesn't have permission, redirect to dashboard
          window.location.href = '/dashboard';
          return;
        }
        this.error = error.response?.data?.error || 'Failed to fetch users';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async fetchUser(id) {
      this.loading = true;
      this.error = null;

      try {
        this.currentUser = await userService.getUser(id);
        return this.currentUser;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to fetch user';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async createUser(userData) {
      this.loading = true;
      this.error = null;

      try {
        const user = await userService.createUser(userData);
        this.users.unshift(user);
        return user;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to create user';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async updateUser(id, userData) {
      this.loading = true;
      this.error = null;

      try {
        const user = await userService.updateUser(id, userData);
        const index = this.users.findIndex(u => u.id === id);
        if (index !== -1) {
          this.users[index] = user;
        }
        if (this.currentUser?.id === id) {
          this.currentUser = user;
        }
        return user;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to update user';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async updateCurrentUser(userData) {
      this.loading = true;
      this.error = null;

      try {
        const user = await userService.updateCurrentUser(userData);
        if (this.currentUser?.id === user.id) {
          this.currentUser = user;
        }
        return user;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to update profile';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async changePassword(id, newPassword) {
      this.error = null;

      try {
        await userService.changePassword(id, newPassword);
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to change password';
        throw error;
      }
    },

    async changeCurrentUserPassword(newPassword) {
      this.error = null;

      try {
        await userService.changeCurrentUserPassword(newPassword);
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to change password';
        throw error;
      }
    },

    async deleteUser(id) {
      this.error = null;

      try {
        await userService.deleteUser(id);
        this.users = this.users.filter(u => u.id !== id);
        if (this.currentUser?.id === id) {
          this.currentUser = null;
        }
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to delete user';
        throw error;
      }
    },

    setCurrentUser(user) {
      this.currentUser = user;
    },

    clearCurrentUser() {
      this.currentUser = null;
    },
  },
});
