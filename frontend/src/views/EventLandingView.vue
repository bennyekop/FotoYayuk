<template>
  <div
    v-if="event"
    class="min-h-screen"
    :style="{ '--event-primary': event.primaryColor, '--event-secondary': event.secondaryColor }"
  >
    <!-- Hero Section -->
    <div
      class="relative h-[60vh] sm:h-[70vh] overflow-hidden"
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
        :style="{ backgroundColor: event.primaryColor + '30' }"
      >
        <svg class="w-32 h-32 opacity-30" :style="{ color: event.primaryColor }" fill="currentColor" viewBox="0 0 24 24">
          <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
        </svg>
      </div>

      <!-- Gradient Overlay -->
      <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

      <!-- Logo -->
      <div
        v-if="event.logoUrl"
        class="absolute top-6 left-4 sm:left-8 bg-white/90 backdrop-blur-sm p-3 sm:p-4 rounded-xl shadow-lg"
      >
        <img :src="event.logoUrl" alt="Logo" class="h-12 sm:h-16 w-auto object-contain" />
      </div>

      <!-- Event Info Overlay -->
      <div class="absolute bottom-0 left-0 right-0 p-6 sm:p-12">
        <div class="max-w-4xl mx-auto text-white">
          <h1 class="text-3xl sm:text-5xl font-bold mb-4">{{ event.name }}</h1>
          <div class="flex flex-wrap gap-4 text-sm sm:text-base">
            <div v-if="event.eventDate" class="flex items-center gap-2">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {{ formatDate(event.eventDate) }}
            </div>
            <div v-if="event.location" class="flex items-center gap-2">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {{ event.location }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Content Section -->
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10">
      <!-- Description -->
      <div v-if="event.eventDescription" class="text-center mb-12">
        <p class="text-lg text-gray-600 leading-relaxed">{{ event.eventDescription }}</p>
      </div>

      <!-- Photo Count -->
      <div class="text-center mb-12">
        <div class="inline-flex items-center gap-2 px-6 py-3 bg-green-50 text-green-700 rounded-full">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
          <span class="font-medium">{{ photoCount }} photos ready to view</span>
        </div>
      </div>

      <!-- CTA Buttons -->
      <div class="flex flex-col sm:flex-row gap-4 justify-center mb-16">
        <button
          type="button"
          class="btn-primary text-lg px-8 py-4 sm:px-10 sm:py-5 w-full sm:w-auto pointer-events-auto"
          :style="{ backgroundColor: event.primaryColor }"
          @click="goToScan"
        >
          <svg class="w-6 h-6 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Find My Photos
        </button>
      </div>

      <!-- How It Works -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-8">
        <div class="text-center">
          <div
            class="w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4"
            :style="{ backgroundColor: event.primaryColor + '20' }"
          >
            <svg class="w-8 h-8" :style="{ color: event.primaryColor }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            </svg>
          </div>
          <h3 class="font-semibold text-gray-900 mb-2">1. Take a Selfie</h3>
          <p class="text-gray-600 text-sm">Capture a clear photo of your face using your device's camera</p>
        </div>

        <div class="text-center">
          <div
            class="w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4"
            :style="{ backgroundColor: event.primaryColor + '20' }"
          >
            <svg class="w-8 h-8" :style="{ color: event.primaryColor }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 class="font-semibold text-gray-900 mb-2">2. AI Matching</h3>
          <p class="text-gray-600 text-sm">Our AI instantly finds all photos containing your face</p>
        </div>

        <div class="text-center">
          <div
            class="w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4"
            :style="{ backgroundColor: event.primaryColor + '20' }"
          >
            <svg class="w-8 h-8" :style="{ color: event.primaryColor }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </div>
          <h3 class="font-semibold text-gray-900 mb-2">3. Download</h3>
          <p class="text-gray-600 text-sm">Download your photos individually or all at once</p>
        </div>
      </div>

      <!-- Privacy Notice -->
      <div class="mt-16 p-6 bg-gray-50 rounded-xl">
        <div class="flex items-start gap-4">
          <svg class="w-6 h-6 text-gray-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <h4 class="font-medium text-gray-900 mb-1">Privacy Notice</h4>
            <p class="text-sm text-gray-600">
              Your selfie is processed locally and never stored on our servers. 
              Face matching happens in real-time and your biometric data is not retained.
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <footer class="border-t border-gray-200 py-8 mt-12">
      <div class="max-w-4xl mx-auto px-4 text-center text-sm text-gray-500">
        <p>Powered by Ekop Media 2026</p>
      </div>
    </footer>
  </div>

  <div v-else-if="loading" class="min-h-screen flex items-center justify-center">
    <LoadingSpinner size="lg" text="Loading event..." />
  </div>

  <div v-else class="min-h-screen flex items-center justify-center">
    <div class="text-center">
      <svg class="w-16 h-16 mx-auto text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <h1 class="text-2xl font-bold text-gray-900 mt-4">Event Not Found</h1>
      <p class="text-gray-600 mt-2">This event may have been removed or is not publicly available.</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { searchService } from '@/services/search.service';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';

const router = useRouter();
const route = useRoute();

const event = ref(null);
const loading = ref(true);
const photoCount = ref(0);

const formatDate = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

const goToScan = () => {
  router.push(`/${route.params.slug}/scan`);
};

const loadEvent = async () => {
  loading.value = true;
  try {
    const eventData = await searchService.getPublicEvent(route.params.slug);
    event.value = eventData;

    // Fetch photo count
    const photosData = await searchService.getPublicEventPhotos(route.params.slug, { limit: 1 });
    photoCount.value = photosData.data.pagination.total;
  } catch (error) {
    console.error('Failed to load event:', error);
    event.value = null;
  } finally {
    loading.value = false;
  }
};

onMounted(loadEvent);
</script>
