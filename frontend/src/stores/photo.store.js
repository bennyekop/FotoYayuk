import { defineStore } from 'pinia';
import { photoService } from '@/services/photo.service';

export const usePhotoStore = defineStore('photo', {
  state: () => ({
    photos: [],
    loading: false,
    error: null,
    uploadProgress: 0,
    isUploading: false,
    processingStatus: null,
  }),

  getters: {
    processedPhotos: (state) =>
      state.photos.filter(p => p.status === 'PROCESSED'),
    pendingPhotos: (state) =>
      state.photos.filter(p => p.status === 'PENDING'),
    failedPhotos: (state) =>
      state.photos.filter(p => p.status === 'FAILED'),
    totalPhotos: (state) => state.photos.length,
  },

  actions: {
    async fetchPhotos(eventId, params = {}) {
      this.loading = true;
      this.error = null;

      try {
        const response = await photoService.getEventPhotos(eventId, params);
        // Map photos to ensure displayUrl is used for S3 photos
        this.photos = (response.data.photos || []).map(photo => ({
          ...photo,
          displayUrl: photo.displayUrl || photo.url
        }));
        return response.data;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to fetch photos';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async uploadPhotos(eventId, files, onProgress) {
      this.isUploading = true;
      this.uploadProgress = 0;
      this.error = null;

      try {
        const result = await photoService.uploadPhotos(eventId, files, onProgress);
        return result;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to upload photos';
        console.error('Upload error:', error);
        throw error;
      } finally {
        this.isUploading = false;
        this.uploadProgress = 0;
      }
    },

    async deletePhoto(id) {
      this.error = null;
      
      try {
        await photoService.deletePhoto(id);
        this.photos = this.photos.filter(p => p.id !== id);
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to delete photo';
        throw error;
      }
    },

    async fetchProcessingStatus(eventId) {
      try {
        this.processingStatus = await photoService.getProcessingStatus(eventId);
        return this.processingStatus;
      } catch (error) {
        throw error;
      }
    },

    async retryFailedPhotos(eventId) {
      try {
        await photoService.retryFailedPhotos(eventId);
      } catch (error) {
        throw error;
      }
    },

    addPhotos(newPhotos) {
      this.photos.unshift(...newPhotos);
    },

    updatePhotoStatus(id, status) {
      const photo = this.photos.find(p => p.id === id);
      if (photo) {
        photo.status = status;
      }
    },

    clearPhotos() {
      this.photos = [];
      this.processingStatus = null;
    },
  },
});
