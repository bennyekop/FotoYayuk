<template>
  <div class="space-y-8">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">Dashboard</h1>
        <p class="text-gray-600 mt-1">Welcome back, {{ authStore.userEmail }}</p>
      </div>
      <Button @click="router.push('/dashboard/events')">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        New Event
      </Button>
    </div>

    <!-- Stats Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="card p-6 hover:shadow-md transition-shadow duration-200">
        <div class="flex items-center gap-4">
          <div class="p-3 bg-indigo-50 rounded-lg">
            <svg class="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <div>
            <p class="text-sm text-gray-600 font-medium">Total Events</p>
            <p class="text-2xl font-bold text-gray-900">{{ eventStore.events.length }}</p>
          </div>
        </div>
      </div>

      <div class="card p-6 hover:shadow-md transition-shadow duration-200">
        <div class="flex items-center gap-4">
          <div class="p-3 bg-green-50 rounded-lg">
            <svg class="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p class="text-sm text-gray-600 font-medium">Published</p>
            <p class="text-2xl font-bold text-gray-900">{{ eventStore.publishedEvents.length }}</p>
          </div>
        </div>
      </div>

      <div class="card p-6 hover:shadow-md transition-shadow duration-200">
        <div class="flex items-center gap-4">
          <div class="p-3 bg-blue-50 rounded-lg">
            <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p class="text-sm text-gray-600 font-medium">Processing</p>
            <p class="text-2xl font-bold text-gray-900">{{ processingCount }}</p>
          </div>
        </div>
      </div>

      <div class="card p-6 hover:shadow-md transition-shadow duration-200">
        <div class="flex items-center gap-4">
          <div class="p-3 bg-purple-50 rounded-lg">
            <svg class="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <p class="text-sm text-gray-600 font-medium">Total Photos</p>
            <p class="text-2xl font-bold text-gray-900">{{ totalPhotos }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Recent Events -->
    <div>
      <h2 class="section-title">Recent Events</h2>
      
      <div v-if="eventStore.loading" class="flex justify-center py-12">
        <LoadingSpinner size="lg" text="Loading events..." />
      </div>
      
      <div v-else-if="eventStore.events.length === 0" class="text-center py-16 bg-white rounded-xl border border-gray-100 shadow-sm">
        <div class="w-20 h-20 mx-auto bg-indigo-50 rounded-full flex items-center justify-center">
          <svg class="w-10 h-10 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
        </div>
        <h3 class="text-lg font-semibold text-gray-900 mt-6">No events yet</h3>
        <p class="text-gray-500 mt-2 max-w-sm mx-auto">Create your first event to start organizing and sharing photos with face recognition</p>
        <Button class="mt-6" @click="router.push('/dashboard/events')">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          <span>Create your first event</span>
        </Button>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div
          v-for="event in eventStore.events.slice(0, 6)"
          :key="event.id"
          class="card group cursor-pointer hover:shadow-lg transition-all duration-300"
          @click="router.push(`/dashboard/events/${event.id}`)"
        >
          <div class="aspect-video bg-gray-100 relative overflow-hidden">
            <img
              v-if="event.heroImageUrl"
              :src="event.heroImageUrl"
              :alt="event.name"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div
              v-else
              class="w-full h-full flex items-center justify-center"
              :style="{ backgroundColor: event.primaryColor + '20' }"
            >
              <svg class="w-12 h-12" :style="{ color: event.primaryColor }" fill="currentColor" viewBox="0 0 24 24">
                <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
              </svg>
            </div>
            <div
              :class="[
                'absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-semibold',
                statusClass(event.status),
              ]"
            >
              {{ event.status }}
            </div>
          </div>
          <div class="p-4">
            <h3 class="font-semibold text-gray-900 truncate text-lg">{{ event.name }}</h3>
            <p class="text-sm text-gray-500 mt-2 font-medium">
              {{ event._count?.photos || 0 }} photos
            </p>
            <div class="flex items-center gap-2 mt-3">
              <span
                class="w-3 h-3 rounded-full ring-2 ring-offset-1"
                :style="{ backgroundColor: event.primaryColor }"
                title="Primary color"
              />
              <span
                class="w-3 h-3 rounded-full ring-2 ring-offset-1"
                :style="{ backgroundColor: event.secondaryColor }"
                title="Secondary color"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import { useEventStore } from '@/stores/event.store';
import { usePhotoStore } from '@/stores/photo.store';
import Button from '@/components/common/Button.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';

const router = useRouter();
const authStore = useAuthStore();
const eventStore = useEventStore();
const photoStore = usePhotoStore();

const processingCount = computed(() => {
  return eventStore.events.reduce((acc, event) => acc + (event._count?.photos || 0), 0);
});

const totalPhotos = computed(() => {
  return eventStore.events.reduce((acc, event) => acc + (event._count?.photos || 0), 0);
});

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

onMounted(async () => {
  // Wait for auth state to be fully initialized
  await authStore.initialize();
  
  // Small delay to ensure auth state is reactive
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // Admin users fetch all events from all photographers
  if (authStore.isAdmin) {
    await eventStore.fetchAllEvents({ limit: 10 });
  } else {
    await eventStore.fetchEvents({ limit: 10 });
  }
});
</script>
