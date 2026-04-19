import api from './api';

export const searchService = {
  async searchBySelfie(eventId, selfieBase64) {
    const response = await api.post('/search/selfie', {
      eventId,
      selfie: selfieBase64,
    });
    return response.data.data;
  },

  async getPublicEvent(slug) {
    const response = await api.get(`/search/event/${slug}`);
    return response.data.data.event;
  },

  async getPublicEventPhotos(slug, params = {}) {
    const response = await api.get(`/search/event/${slug}/photos`, { params });
    return response.data;
  },
};
