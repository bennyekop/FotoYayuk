import { defineStore } from 'pinia';
import { eventService } from '@/services/event.service';

export const useEventStore = defineStore('event', {
  state: () => ({
    events: [],
    currentEvent: null,
    loading: false,
    error: null,
    pagination: {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    },
    photographers: [],
  }),

  getters: {
    publishedEvents: (state) =>
      state.events.filter(e => e.status === 'PUBLISHED'),
    draftEvents: (state) =>
      state.events.filter(e => e.status === 'DRAFT'),
    archivedEvents: (state) =>
      state.events.filter(e => e.status === 'ARCHIVED'),
  },

  actions: {
    async fetchEvents(params = {}) {
      this.loading = true;
      this.error = null;

      try {
        const response = await eventService.getEvents(params);
        this.events = response.data.events;
        this.pagination = response.data.pagination;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to fetch events';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async fetchAllEvents(params = {}) {
      this.loading = true;
      this.error = null;

      try {
        const response = await eventService.getAllEvents(params);
        this.events = response.data.events;
        this.pagination = response.data.pagination;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to fetch events';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async fetchPhotographers() {
      this.loading = true;
      this.error = null;

      try {
        const response = await eventService.getPhotographers();
        this.photographers = response.data.photographers;
        return this.photographers;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to fetch photographers';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async fetchEvent(id) {
      this.loading = true;
      this.error = null;
      
      try {
        this.currentEvent = await eventService.getEvent(id);
        return this.currentEvent;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to fetch event';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async createEvent(eventData) {
      this.loading = true;
      this.error = null;
      
      try {
        const event = await eventService.createEvent(eventData);
        this.events.unshift(event);
        return event;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to create event';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async updateEvent(id, eventData) {
      this.loading = true;
      this.error = null;
      
      try {
        const event = await eventService.updateEvent(id, eventData);
        const index = this.events.findIndex(e => e.id === id);
        if (index !== -1) {
          this.events[index] = event;
        }
        if (this.currentEvent?.id === id) {
          this.currentEvent = event;
        }
        return event;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to update event';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async deleteEvent(id) {
      this.error = null;
      
      try {
        await eventService.deleteEvent(id);
        this.events = this.events.filter(e => e.id !== id);
        if (this.currentEvent?.id === id) {
          this.currentEvent = null;
        }
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to delete event';
        throw error;
      }
    },

    async uploadAsset(id, type, file) {
      this.loading = true;
      this.error = null;
      
      try {
        let result;
        if (type === 'logo') {
          result = await eventService.uploadLogo(id, file);
        } else {
          result = await eventService.uploadHeroImage(id, file);
        }
        
        const index = this.events.findIndex(e => e.id === id);
        if (index !== -1) {
          this.events[index] = result.event;
        }
        if (this.currentEvent?.id === id) {
          this.currentEvent = result.event;
        }
        
        return result;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to upload asset';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async publishEvent(id) {
      this.error = null;

      try {
        const event = await eventService.publishEvent(id);
        const index = this.events.findIndex(e => e.id === id);
        if (index !== -1) {
          this.events[index] = event;
        }
        if (this.currentEvent?.id === id) {
          this.currentEvent = event;
        }
        return event;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to publish event';
        throw error;
      }
    },

    async archiveEvent(id) {
      try {
        const event = await eventService.archiveEvent(id);
        const index = this.events.findIndex(e => e.id === id);
        if (index !== -1) {
          this.events[index] = event;
        }
        return event;
      } catch (error) {
        throw error;
      }
    },

    setCurrentEvent(event) {
      this.currentEvent = event;
    },

    clearCurrentEvent() {
      this.currentEvent = null;
    },
  },
});
