import api from './api';

export const photoService = {
  async uploadPhotos(eventId, files, onProgress) {
    const formData = new FormData();

    // Add eventId to FormData (required by backend)
    formData.append('eventId', eventId);

    for (const file of files) {
      formData.append('photos', file);
    }

    const response = await api.post('/photos/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
    });

    return response.data;
  },

  async getEventPhotos(eventId, params = {}) {
    const response = await api.get(`/photos/event/${eventId}`, { params });
    return response.data;
  },

  async getPhoto(id) {
    const response = await api.get(`/photos/${id}`);
    return response.data.data.photo;
  },

  async deletePhoto(id) {
    const response = await api.delete(`/photos/${id}`);
    return response.data;
  },

  async getProcessingStatus(eventId) {
    const response = await api.get(`/photos/status/${eventId}`);
    return response.data.data;
  },

  async retryFailedPhotos(eventId) {
    const response = await api.post(`/photos/retry/${eventId}`);
    return response.data;
  },
};
