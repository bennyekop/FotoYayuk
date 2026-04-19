import api from './api';

export const userService = {
  async getUsers(params = {}) {
    const response = await api.get('/users', { params });
    return response.data;
  },

  async getUser(id) {
    const response = await api.get(`/users/${id}`);
    return response.data.data.user;
  },

  async createUser(userData) {
    const response = await api.post('/users', userData);
    return response.data.data.user;
  },

  async updateUser(id, userData) {
    const response = await api.put(`/users/${id}`, userData);
    return response.data.data.user;
  },

  async updateCurrentUser(userData) {
    const response = await api.put('/users/me', userData);
    return response.data.data.user;
  },

  async changePassword(id, newPassword) {
    const response = await api.put(`/users/${id}/change-password`, { newPassword });
    return response.data;
  },

  async changeCurrentUserPassword(newPassword) {
    const response = await api.put('/users/me/change-password', { newPassword });
    return response.data;
  },

  async deleteUser(id) {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },
};
