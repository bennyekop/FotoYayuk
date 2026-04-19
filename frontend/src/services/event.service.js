import api from './api';

export const eventService = {
  async getEvents(params = {}) {
    const response = await api.get('/events', { params });
    return response.data;
  },

  async getAllEvents(params = {}) {
    const response = await api.get('/events/all', { params });
    return response.data;
  },

  async getPhotographers() {
    const response = await api.get('/events/photographers');
    return response.data;
  },

  async getEvent(id) {
    const response = await api.get(`/events/${id}`);
    return response.data.data.event;
  },

  async createEvent(eventData) {
    const response = await api.post('/events', eventData);
    return response.data.data.event;
  },

  async updateEvent(id, eventData) {
    const response = await api.put(`/events/${id}`, eventData);
    return response.data.data.event;
  },

  async deleteEvent(id) {
    const response = await api.delete(`/events/${id}`);
    return response.data;
  },

  async uploadLogo(id, file) {
    const formData = new FormData();
    formData.append('logo', file);

    const response = await api.post(`/events/${id}/logo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data;
  },

  async uploadHeroImage(id, file) {
    const formData = new FormData();
    formData.append('hero', file);

    const response = await api.post(`/events/${id}/hero`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data;
  },

  async publishEvent(id) {
    const response = await api.patch(`/events/${id}/publish`);
    return response.data.data.event;
  },

  async archiveEvent(id) {
    const response = await api.patch(`/events/${id}/archive`);
    return response.data.data.event;
  },
};
