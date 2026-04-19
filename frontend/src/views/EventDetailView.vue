<template>
  <div v-if="event" class="space-y-6">
    <!-- Header with navigation -->
    <div class="flex items-center gap-4">
      <button
        class="p-2 text-gray-500 hover:text-gray-700 touch-target"
        @click="router.back()"
      >
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <div class="flex-1">
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">{{ event.name }}</h1>
        <p class="text-gray-600 mt-1">Event Details</p>
      </div>
    </div>

    <!-- Event Preview Card -->
    <div class="card overflow-hidden">
      <div
        class="aspect-video sm:aspect-[21/9] relative"
        :style="{ backgroundColor: event.primaryColor + '15' }"
      >
        <img
          v-if="event.heroImageUrl"
          :src="event.heroImageUrl"
          :alt="event.name"
          class="w-full h-full object-cover"
        />
        <div
          v-else
          class="w-full h-full flex items-center justify-center"
        >
          <svg class="w-20 h-20 opacity-30" :style="{ color: event.primaryColor }" fill="currentColor" viewBox="0 0 24 24">
            <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
          </svg>
        </div>
        <div
          v-if="event.logoUrl"
          class="absolute top-4 left-4 bg-white/90 backdrop-blur-sm p-3 rounded-lg shadow-lg"
        >
          <img :src="event.logoUrl" alt="Logo" class="h-12 w-auto object-contain" />
        </div>
      </div>
      <div class="p-6">
        <div class="flex flex-wrap items-center gap-4 mb-4">
          <span
            :class="[
              'px-3 py-1 rounded-full text-sm font-medium',
              statusClass(event.status),
            ]"
          >
            {{ event.status }}
          </span>
          <div class="flex items-center gap-2">
            <span class="w-4 h-4 rounded-full" :style="{ backgroundColor: event.primaryColor }" />
            <span class="w-4 h-4 rounded-full" :style="{ backgroundColor: event.secondaryColor }" />
          </div>
        </div>
        
        <p v-if="event.eventDescription" class="text-gray-600 mb-4">
          {{ event.eventDescription }}
        </p>
        
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div v-if="event.eventDate" class="flex items-center gap-2 text-gray-600">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {{ formatDate(event.eventDate) }}
          </div>
          <div v-if="event.location" class="flex items-center gap-2 text-gray-600">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {{ event.location }}
          </div>
        </div>
      </div>
    </div>

    <!-- Actions -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <Button @click="router.push(`/dashboard/events/${event.id}/edit`)">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
        Edit
      </Button>
      <Button @click="router.push(`/dashboard/events/${event.id}/upload`)">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
        </svg>
        Upload
      </Button>
      <Button
        v-if="event.status !== 'PUBLISHED'"
        variant="secondary"
        :loading="publishing"
        @click="publishEvent"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
        {{ publishing ? 'Publishing...' : 'Publish' }}
      </Button>
      <Button
        v-else
        variant="outline"
        :style="{ borderColor: event.primaryColor, color: event.primaryColor }"
        @click="openPublicView"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
        </svg>
        Preview
      </Button>
      <Button
        v-if="event.status === 'PUBLISHED'"
        variant="primary"
        :style="{ backgroundColor: event.primaryColor }"
        @click="openFaceScan"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        Open Face Scan
      </Button>
    </div>

    <!-- Photos Section -->
    <div>
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-xl font-bold text-gray-900">Photos</h2>
        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-600">
            {{ photoStore.processedPhotos.length }} / {{ photoStore.totalPhotos }} processed
          </span>
          <button
            v-if="photoStore.photos.length > 0"
            class="px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
            @click="deleteAllPhotos"
            :disabled="deletingAll"
          >
            <svg class="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            {{ deletingAll ? 'Deleting...' : 'Delete All' }}
          </button>
          <button
            class="p-2 text-gray-500 hover:text-gray-700 touch-target"
            @click="refreshPhotos"
          >
            <svg class="w-5 h-5" :class="{ 'animate-spin': photoStore.loading }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      <div v-if="photoStore.loading && photoStore.photos.length === 0" class="flex justify-center py-12">
        <LoadingSpinner size="lg" text="Loading photos..." />
      </div>

      <div v-else-if="photoStore.photos.length === 0" class="text-center py-12">
        <svg class="w-16 h-16 mx-auto text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <p class="text-gray-600 mt-4">No photos uploaded yet</p>
        <Button class="mt-4" @click="router.push(`/dashboard/events/${event.id}/upload`)">
          Upload Photos
        </Button>
      </div>

      <div v-else>
        <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          <div
            v-for="photo in displayedPhotos"
            :key="photo.id"
            class="aspect-square relative rounded-lg overflow-hidden group cursor-pointer"
          >
            <img
              :src="photo.displayUrl || photo.url"
              :alt="'Photo ' + photo.id"
              class="w-full h-full object-cover"
              @click="viewPhoto(photo)"
            />

            <!-- Delete Button -->
            <button
              class="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full shadow-lg hover:bg-red-600 transition-colors z-10"
              @click.stop="deletePhoto(photo)"
              title="Delete photo"
              type="button"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>

            <!-- Status Indicator -->
            <div
              :class="[
                'absolute inset-0 flex items-center justify-center pointer-events-none',
                photo.status === 'PROCESSED' ? 'bg-green-500/20' : 'bg-gray-500/20',
              ]"
            >
              <svg
                v-if="photo.status === 'PROCESSED'"
                class="w-6 h-6 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <svg
                v-else-if="photo.status === 'PROCESSING'"
                class="w-6 h-6 text-blue-600 animate-spin"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <svg
                v-else
                class="w-6 h-6 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        <!-- Load More Button -->
        <div v-if="hasMorePhotos" class="text-center mt-6">
          <Button
            variant="outline"
            :loading="loadingMore"
            @click="loadMorePhotos"
          >
            <span v-if="loadingMore">Loading...</span>
            <span v-else>Load More ({{ photoStore.totalPhotos - displayedPhotos.length }} remaining)</span>
          </Button>
        </div>
      </div>
    </div>

    <!-- Processing Status -->
    <div v-if="photoStore.processingStatus" class="card p-6">
      <h3 class="font-semibold text-gray-900 mb-4">Processing Status</h3>
      <div class="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div class="text-center">
          <p class="text-2xl font-bold text-gray-900">{{ photoStore.processingStatus.total }}</p>
          <p class="text-sm text-gray-500">Total</p>
        </div>
        <div class="text-center">
          <p class="text-2xl font-bold text-yellow-600">{{ photoStore.processingStatus.pending }}</p>
          <p class="text-sm text-gray-500">Pending</p>
        </div>
        <div class="text-center">
          <p class="text-2xl font-bold text-blue-600">{{ photoStore.processingStatus.processing }}</p>
          <p class="text-sm text-gray-500">Processing</p>
        </div>
        <div class="text-center">
          <p class="text-2xl font-bold text-green-600">{{ photoStore.processingStatus.processed }}</p>
          <p class="text-sm text-gray-500">Processed</p>
        </div>
        <div class="text-center">
          <p class="text-2xl font-bold text-red-600">{{ photoStore.processingStatus.failed }}</p>
          <p class="text-sm text-gray-500">Failed</p>
        </div>
      </div>
      <div class="mt-4">
        <ProgressBar
          :percentage="photoStore.processingStatus.progress"
          :show-label="true"
        />
      </div>
    </div>
  </div>

  <div v-else-if="isLoading" class="flex justify-center py-12">
    <LoadingSpinner size="lg" text="Loading event..." />
  </div>

  <div v-else-if="loadError" class="text-center py-12">
    <svg class="w-16 h-16 mx-auto text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
    <h3 class="text-lg font-semibold text-gray-900 mt-4">Error Loading Event</h3>
    <p class="text-gray-600 mt-2">{{ loadError }}</p>
    <Button class="mt-4" @click="router.back()">
      Go Back
    </Button>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import { useEventStore } from '@/stores/event.store';
import { usePhotoStore } from '@/stores/photo.store';
import Button from '@/components/common/Button.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import ProgressBar from '@/components/common/ProgressBar.vue';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const eventStore = useEventStore();
const photoStore = usePhotoStore();

const publishing = ref(false);
const isLoading = ref(true);
const loadError = ref('');
const deletingAll = ref(false);

// Pagination for photos
const photosPage = ref(1);
const photosPerPage = 48;
const loadingMore = ref(false);

const event = computed(() => eventStore.currentEvent);

const displayedPhotos = computed(() => {
  return photoStore.photos.slice(0, photosPage.value * photosPerPage);
});

const hasMorePhotos = computed(() => {
  return displayedPhotos.value.length < photoStore.photos.length;
});

const loadMorePhotos = async () => {
  if (!hasMorePhotos.value || loadingMore.value) return;
  
  loadingMore.value = true;
  photosPage.value++;
  
  // If we need more photos than currently loaded, fetch from API
  if (photosPage.value * photosPerPage > photoStore.photos.length) {
    try {
      await photoStore.fetchPhotos(event.value.id, {
        page: Math.ceil((photosPage.value * photosPerPage) / 50),
        limit: 50
      });
    } catch (error) {
      console.error('Failed to load more photos:', error);
    }
  }
  
  loadingMore.value = false;
};

const statusClass = (status) => {
  switch (status) {
    case 'PUBLISHED':
      return 'bg-green-100 text-green-700';
    case 'DRAFT':
      return 'bg-gray-100 text-gray-700';
    case 'ARCHIVED':
      return 'bg-yellow-100 text-yellow-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
};

const formatDate = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

const publishEvent = async () => {
  if (!event.value) return;

  publishing.value = true;

  try {
    await eventStore.publishEvent(event.value.id);
    // Refresh the current event to show updated status
    await eventStore.fetchEvent(event.value.id);
  } catch (error) {
    console.error('Failed to publish event:', error);
    alert('Failed to publish event. Please try again.');
  } finally {
    publishing.value = false;
  }
};

const openPublicView = () => {
  if (!event.value) return;
  window.open(`/${event.value.slug}`, '_blank');
};

const openFaceScan = () => {
  if (!event.value) return;
  window.open(`/${event.value.slug}/scan`, '_blank');
};

const refreshPhotos = async () => {
  if (!event.value) return;
  await photoStore.fetchPhotos(event.value.id);
  await photoStore.fetchProcessingStatus(event.value.id);
};

const viewPhoto = (photo) => {
  // Could open a lightbox here
  console.log('View photo:', photo);
};

const deletePhoto = async (photo) => {
  console.log('Deleting photo:', photo.id);

  if (!confirm(`Are you sure you want to delete this photo? This action cannot be undone.`)) {
    console.log('Delete cancelled');
    return;
  }

  console.log('Sending delete request to /api/photos/' + photo.id);

  try {
    const token = localStorage.getItem('token');
    console.log('Token exists:', !!token);

    const response = await fetch(`/api/photos/${photo.id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    console.log('Response status:', response.status);
    const data = await response.json();
    console.log('Response data:', data);

    if (!response.ok) {
      throw new Error(data.message || data.error || 'Failed to delete photo');
    }

    // Remove from local store
    const index = photoStore.photos.findIndex(p => p.id === photo.id);
    if (index !== -1) {
      photoStore.photos.splice(index, 1);
      console.log('Photo removed from store');
    } else {
      console.warn('Photo not found in store');
    }

    // Refresh processing status
    if (event.value) {
      await photoStore.fetchProcessingStatus(event.value.id);
      console.log('Processing status refreshed');
    }

    alert('Photo deleted successfully');
  } catch (error) {
    console.error('Failed to delete photo:', error);
    alert('Failed to delete photo: ' + error.message);
  }
};

const deleteAllPhotos = async () => {
  if (!event.value || photoStore.photos.length === 0) return;

  const confirmed = confirm(`⚠️ WARNING: Are you sure you want to delete ALL ${photoStore.photos.length} photos from this event? This will delete photos from S3 storage and CANNOT be undone!`);
  if (!confirmed) return;

  deletingAll.value = true;

  try {
    // Delete all photos
    const photosToDelete = [...photoStore.photos];
    let deletedCount = 0;
    let failedCount = 0;

    for (const photo of photosToDelete) {
      try {
        await photoStore.deletePhoto(photo.id);
        deletedCount++;
      } catch (err) {
        console.error(`Failed to delete photo ${photo.id}:`, err);
        failedCount++;
      }
    }

    // Clear the photo store
    photoStore.photos = [];
    photosPage.value = 1;

    // Refresh processing status
    await photoStore.fetchProcessingStatus(event.value.id);

    // Show result
    if (failedCount === 0) {
      alert(`✅ Successfully deleted all ${deletedCount} photos!`);
    } else {
      alert(`⚠️ Deleted ${deletedCount} photos, but ${failedCount} failed. Please try again.`);
    }
  } catch (error) {
    console.error('Delete all failed:', error);
    alert('Failed to delete photos: ' + (error.message || 'Unknown error'));
  } finally {
    deletingAll.value = false;
  }
};

const loadEvent = async (eventId) => {
  isLoading.value = true;
  loadError.value = '';
  
  try {
    // Wait for auth to be initialized
    await authStore.initialize();
    
    await eventStore.fetchEvent(eventId);
    
    if (eventStore.currentEvent) {
      await photoStore.fetchPhotos(eventId);
      await photoStore.fetchProcessingStatus(eventId);
    } else {
      loadError.value = 'Event not found or you don\'t have permission to view it';
    }
  } catch (error) {
    console.error('Failed to load event:', error);
    loadError.value = error.response?.data?.error || 'Failed to load event';
  } finally {
    isLoading.value = false;
  }
};

watch(
  () => route.params.id,
  async (newId) => {
    if (newId) {
      await loadEvent(newId);
    }
  },
  { immediate: true }
);

onMounted(async () => {
  if (route.params.id) {
    await loadEvent(route.params.id);
  } else {
    isLoading.value = false;
    loadError.value = 'No event ID provided';
  }
});
</script>
