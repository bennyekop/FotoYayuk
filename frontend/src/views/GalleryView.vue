<template>
  <div
    v-if="event"
    class="min-h-screen bg-gray-50"
    :style="{ '--event-primary': event.primaryColor, '--event-secondary': event.secondaryColor }"
  >
    <!-- Header -->
    <div class="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div class="max-w-7xl mx-auto px-4 py-4">
        <div class="flex items-center justify-between">
          <button
            class="p-2 text-gray-500 hover:text-gray-700 touch-target"
            @click="goBack"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div class="flex items-center gap-2">
            <img
              v-if="event.logoUrl"
              :src="event.logoUrl"
              alt="Logo"
              class="h-8 w-auto object-contain"
            />
            <h1 class="text-lg font-semibold text-gray-900 truncate max-w-[150px] sm:max-w-xs">
              {{ event.name }}
            </h1>
          </div>
          <button
            v-if="filteredPhotos.length > 0"
            class="p-2 text-primary hover:text-primary-dark touch-target"
            @click="downloadAll"
            title="Download All"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </button>
        </div>

        <!-- Filter Tabs -->
        <div v-if="isFilteredMode" class="flex gap-2 mt-4 overflow-x-auto">
          <div
            class="px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors text-white"
            :style="{ backgroundColor: event.primaryColor }"
          >
            My Photos ({{ matchedPhotos.length }})
          </div>
        </div>
      </div>
    </div>

    <!-- Gallery Grid -->
    <div class="max-w-7xl mx-auto px-4 py-6">
      <!-- Loading State -->
      <div v-if="loading && photos.length === 0" class="flex justify-center py-20">
        <LoadingSpinner size="lg" text="Loading photos..." />
      </div>

      <!-- Empty State -->
      <div v-else-if="filteredPhotos.length === 0" class="text-center py-20">
        <svg class="w-16 h-16 mx-auto text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <h3 class="text-lg font-medium text-gray-900 mt-4">
          No photos found
        </h3>
        <p class="text-gray-600 mt-2">
          Try taking another selfie
        </p>
        <button
          class="mt-4 btn-primary"
          :style="{ backgroundColor: event.primaryColor }"
          @click="retakeSelfie"
        >
          Retake Selfie
        </button>
      </div>

      <!-- Masonry Grid with Infinite Scroll -->
      <div
        v-if="displayedPhotos.length > 0"
        class="columns-2 sm:columns-3 md:columns-4 gap-4 space-y-4"
      >
        <div
          v-for="photo in displayedPhotos"
          :key="photo.id"
          class="break-inside-avoid relative group cursor-pointer"
          @click="openLightbox(photo)"
        >
          <img
            :src="photo.displayUrl || photo.url"
            :alt="'Photo ' + photo.id"
            loading="lazy"
            class="w-full rounded-xl shadow-sm group-hover:shadow-md transition-shadow"
            @error="handleImageError($event, photo)"
          />

          <!-- Hover Overlay -->
          <div class="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors rounded-xl flex items-center justify-center">
            <svg class="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
            </svg>
          </div>
        </div>
      </div>

      <!-- Load More -->
      <div v-if="hasMore" class="text-center mt-8">
        <button
          class="btn-outline px-8 py-3"
          :style="{ borderColor: event.primaryColor, color: event.primaryColor }"
          :disabled="loadingMore"
          @click="loadMore"
        >
          <span v-if="loadingMore">Loading...</span>
          <span v-else>Load More</span>
        </button>
      </div>
    </div>

    <!-- Lightbox Modal -->
    <div
      v-if="lightboxPhoto"
      class="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
      @click="closeLightbox"
    >
      <button
        class="absolute top-4 right-4 p-2 text-white/70 hover:text-white touch-target"
        @click="closeLightbox"
      >
        <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <img
        :src="lightboxPhoto.displayUrl || lightboxPhoto.url"
        :alt="'Photo ' + lightboxPhoto.id"
        class="max-w-full max-h-[85vh] object-contain rounded-lg"
        @click.stop
      />

      <div class="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
        <div class="flex items-center justify-center gap-4">
          <a
            :href="lightboxPhoto.displayUrl || lightboxPhoto.url"
            :download="`photo-${lightboxPhoto.id}.jpg`"
            class="px-6 py-3 bg-white text-gray-900 rounded-full font-medium hover:bg-gray-100 transition-colors"
            @click.stop
          >
            <svg class="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download
          </a>
        </div>
      </div>
    </div>
  </div>

  <div v-else-if="loading" class="min-h-screen flex items-center justify-center">
    <LoadingSpinner size="lg" text="Loading event..." />
  </div>

  <div v-else class="min-h-screen flex items-center justify-center">
    <div class="text-center">
      <h1 class="text-2xl font-bold text-gray-900">Event Not Found</h1>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { searchService } from '@/services/search.service';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';

const router = useRouter();
const route = useRoute();

const event = ref(null);
const loading = ref(true);
const loadingMore = ref(false);

const photos = ref([]);
const matchedPhotos = ref([]);
const lightboxPhoto = ref(null);

const page = ref(1);
const limit = 50;
const hasMore = ref(false);
const autoScrollEnabled = ref(true);

const filterMode = ref('matches');
const isFilteredMode = ref(false);

const totalPhotos = computed(() => matchedPhotos.value.length);

const filteredPhotos = computed(() => {
  return matchedPhotos.value;
});

const displayedPhotos = computed(() => {
  return filteredPhotos.value;
});

// Infinite scroll handler
const handleScroll = () => {
  if (!autoScrollEnabled.value || loadingMore.value || !hasMore.value) return;

  const scrollTop = window.scrollY;
  const scrollHeight = document.documentElement.scrollHeight;
  const clientHeight = window.innerHeight;

  // Load more when user is 80% down the page
  if (scrollTop + clientHeight >= scrollHeight * 0.8) {
    loadMore();
  }
};

const loadEvent = async () => {
  loading.value = true;
  try {
    event.value = await searchService.getPublicEvent(route.params.slug);
    await loadPhotos();
    
    // Check for matched photos from session
    const stored = sessionStorage.getItem('matchedPhotos');
    if (stored) {
      matchedPhotos.value = JSON.parse(stored);
      isFilteredMode.value = true;
      
      // If coming from face scan, default to matches view
      if (route.query.filter === 'matches') {
        filterMode.value = 'matches';
      }
    }
  } catch (error) {
    console.error('Failed to load event:', error);
  } finally {
    loading.value = false;
  }
};

const loadPhotos = async () => {
  try {
    const response = await searchService.getPublicEventPhotos(route.params.slug, {
      page: page.value,
      limit,
    });

    const newPhotos = (response.data.photos || []).map(photo => ({
      ...photo,
      displayUrl: photo.displayUrl || photo.url
    }));
    photos.value = page.value === 1 ? newPhotos : [...photos.value, ...newPhotos];

    hasMore.value = response.data.pagination.page < response.data.pagination.totalPages;
  } catch (error) {
    console.error('Failed to load photos:', error);
  }
};

const loadMore = async () => {
  if (loadingMore.value || !hasMore.value) return;

  loadingMore.value = true;
  page.value++;
  await loadPhotos();
  loadingMore.value = false;
};

const isMatched = (photoId) => {
  return matchedPhotos.value.some(p => p.id === photoId);
};

const openLightbox = (photo) => {
  lightboxPhoto.value = photo;
};

const closeLightbox = () => {
  lightboxPhoto.value = null;
};

const handleImageError = (event, photo) => {
  // Fallback for broken images
  event.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIGZpbGw9IiNGN0Y3RjciLz48cGF0aCBkPSJNMjEgMTlWNUMyMSAzLjg5NTQzIDIwLjEwNDYgMyAxOSAzSDVDMzguODk1NDMgMyAzIDMuODk1NDMgMyA1VjE5QzMgMjAuMTA0NiAyMSAyMSAyMC4xMDQ2IDIxIDE5WiIgZmlsbD0iI0U1RTVFNSIvPjxjaXJjbGUgY3g9IjEyIiBjeT0iMTAiIHI9IjMiIGZpbGw9IiNDQ0NDQ0MiLz48cGF0aCBkPSJNMjEgMTlMMTYgMTJMMTEgMTlMMjEgMTlaIiBmaWxsPSIjQ0NDQ0NDIi8+PC9zdmc+';
};

const downloadAll = async () => {
  if (matchedPhotos.value.length === 0) return;

  // Download matched photos only
  for (const photo of matchedPhotos.value.slice(0, 10)) {
    const link = document.createElement('a');
    link.href = photo.displayUrl || photo.url;
    link.download = `photo-${photo.id}.jpg`;
    link.click();
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  if (matchedPhotos.value.length > 10) {
    alert('Downloaded first 10 photos. For full gallery download, please contact the photographer.');
  }
};

const retakeSelfie = () => {
  router.push(`/${route.params.slug}/scan`);
};

const goBack = () => {
  router.push(`/${route.params.slug}`);
};

onMounted(() => {
  loadEvent();
  // Add scroll listener for infinite scroll
  window.addEventListener('scroll', handleScroll);
});

onUnmounted(() => {
  // Clean up scroll listener
  window.removeEventListener('scroll', handleScroll);
});
</script>
