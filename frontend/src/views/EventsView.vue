<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">Events</h1>
        <p class="text-gray-600 mt-1">Manage your photo events</p>
      </div>
      <Button @click="showCreateModal = true">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        New Event
      </Button>
    </div>

    <!-- Filter Tabs -->
    <div class="border-b border-gray-200">
      <div class="flex gap-8 overflow-x-auto no-scrollbar">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          :class="[
            'pb-4 text-sm font-medium whitespace-nowrap border-b-2 transition-all duration-200',
            activeTab === tab.value
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300',
          ]"
          @click="activeTab = tab.value"
        >
          {{ tab.label }}
          <span
            :class="[
              'ml-2 px-2 py-0.5 rounded-full text-xs',
              activeTab === tab.value
                ? 'bg-indigo-100 text-indigo-700'
                : 'bg-gray-100 text-gray-600',
            ]"
          >
            {{ getTabCount(tab.value) }}
          </span>
        </button>
      </div>
    </div>

    <!-- Events Grid -->
    <div v-if="eventStore.loading" class="flex justify-center py-12">
      <LoadingSpinner size="lg" text="Loading events..." />
    </div>

    <div v-else-if="filteredEvents.length === 0" class="text-center py-16 bg-white rounded-xl border border-gray-100 shadow-sm">
      <div
        class="w-20 h-20 mx-auto rounded-full flex items-center justify-center"
        :class="{
          'bg-indigo-50': activeTab === 'all',
          'bg-green-50': activeTab === 'published',
          'bg-gray-50': activeTab === 'draft',
          'bg-yellow-50': activeTab === 'archived',
        }"
      >
        <svg
          class="w-10 h-10"
          :class="{
            'text-indigo-600': activeTab === 'all',
            'text-green-600': activeTab === 'published',
            'text-gray-600': activeTab === 'draft',
            'text-yellow-600': activeTab === 'archived',
          }"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      </div>
      <h3 class="text-lg font-semibold text-gray-900 mt-6">
        {{ getEmptyStateTitle() }}
      </h3>
      <p class="text-gray-500 mt-2 max-w-sm mx-auto">
        {{ getEmptyStateMessage() }}
      </p>
      <div class="flex gap-3 justify-center mt-6">
        <Button v-if="activeTab !== 'all'" variant="outline" @click="activeTab = 'all'">
          <span>View all events</span>
        </Button>
        <Button @click="showCreateModal = true">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          <span>Create event</span>
        </Button>
      </div>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div
        v-for="event in filteredEvents"
        :key="event.id"
        class="card group cursor-pointer hover:shadow-lg transition-all duration-300"
      >
        <div class="aspect-video bg-gray-100 relative overflow-hidden" @click="viewEvent(event.id)">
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
          <p v-if="event.location" class="text-sm text-gray-500 mt-2 flex items-center gap-1">
            <svg class="w-4 h-4 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {{ event.location }}
          </p>
          <p class="text-sm text-gray-500 mt-2 font-medium">
            {{ event._count?.photos || 0 }} photos
          </p>
          <p v-if="authStore.userRole === 'ADMIN' && event.photographer" class="text-xs text-gray-400 mt-1">
            by {{ event.photographer.email }}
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
          <div v-if="event.assignedUser" class="mt-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Assigned to: {{ event.assignedUser.email }}
          </div>
          <div class="flex gap-2 mt-4 pt-4 border-t border-gray-100">
            <Button size="sm" class="flex-1" @click="viewEvent(event.id)">View</Button>
            <Button size="sm" variant="outline" class="flex-1" @click="editEvent(event.id)">Edit</Button>
            <Button
              size="sm"
              variant="danger"
              class="flex-0"
              @click.stop="confirmDelete(event)"
              title="Delete event"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </Button>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Event Modal -->
    <Modal
      v-model="showCreateModal"
      title="Create New Event"
      @update:model-value="resetForm"
    >
      <form @submit.prevent="createEvent" class="space-y-4">
        <Input
          v-model="formData.name"
          label="Event Name"
          placeholder="e.g., Smith Wedding 2024"
          required
          :disabled="creating"
        />

        <Input
          v-model="formData.location"
          label="Location"
          placeholder="e.g., Grand Hotel, New York"
          :disabled="creating"
        />

        <Input
          v-model="formData.eventDate"
          type="date"
          label="Event Date"
          :disabled="creating"
        />

        <div class="grid grid-cols-2 gap-4">
          <Input
            v-model="formData.primaryColor"
            type="color"
            label="Primary Color"
            hint="#4F46E5"
            :disabled="creating"
          />
          <Input
            v-model="formData.secondaryColor"
            type="color"
            label="Secondary Color"
            hint="#06B6D4"
            :disabled="creating"
          />
        </div>

        <!-- Assign to Photographer (Admin Only) -->
        <div v-if="authStore.isAdmin">
          <label class="block text-sm font-medium text-gray-700 mb-1">
            Assign to Photographer
          </label>
          <select
            v-model="formData.assignedUserId"
            class="input-field w-full"
            :disabled="creating"
          >
            <option value="">Unassigned (Admin only)</option>
            <option
              v-for="photographer in eventStore.photographers"
              :key="photographer.id"
              :value="photographer.id"
            >
              {{ photographer.email }} ({{ photographer._count?.events || 0 }} events)
            </option>
          </select>
          <p class="text-xs text-gray-500 mt-1">Assigned photographer can manage this event</p>
        </div>

        <div class="flex gap-3 pt-4">
          <Button type="button" variant="outline" fullWidth @click="showCreateModal = false">
            Cancel
          </Button>
          <Button type="submit" :loading="creating" fullWidth>
            Create Event
          </Button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useEventStore } from '@/stores/event.store';
import { useAuthStore } from '@/stores/auth.store';
import Button from '@/components/common/Button.vue';
import Input from '@/components/common/Input.vue';
import Modal from '@/components/common/Modal.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';

const router = useRouter();
const eventStore = useEventStore();
const authStore = useAuthStore();

const showCreateModal = ref(false);
const activeTab = ref('all');
const creating = ref(false);

const tabs = [
  { value: 'all', label: 'All Events' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
];

const formData = ref({
  name: '',
  location: '',
  eventDate: '',
  primaryColor: '#4F46E5',
  secondaryColor: '#06B6D4',
  assignedUserId: '',
});

const filteredEvents = computed(() => {
  const events = eventStore.events;

  switch (activeTab.value) {
    case 'published':
      return eventStore.publishedEvents;
    case 'draft':
      return eventStore.draftEvents;
    case 'archived':
      return eventStore.archivedEvents;
    default:
      return events;
  }
});

const getTabCount = (tab) => {
  switch (tab) {
    case 'all':
      return eventStore.events.length;
    case 'published':
      return eventStore.publishedEvents.length;
    case 'draft':
      return eventStore.draftEvents.length;
    case 'archived':
      return eventStore.archivedEvents.length;
    default:
      return 0;
  }
};

const getEmptyStateTitle = () => {
  switch (activeTab.value) {
    case 'all':
      return 'No events yet';
    case 'published':
      return 'No published events';
    case 'draft':
      return 'No draft events';
    case 'archived':
      return 'No archived events';
    default:
      return 'No events';
  }
};

const getEmptyStateMessage = () => {
  switch (activeTab.value) {
    case 'all':
      return 'Create your first event to start organizing and sharing photos with face recognition';
    case 'published':
      return 'Publish an event to make it available for public viewing';
    case 'draft':
      return 'Create a draft event to prepare it before publishing';
    case 'archived':
      return 'Archive events to keep them organized and out of the way';
    default:
      return '';
  }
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

const viewEvent = (id) => {
  router.push(`/dashboard/events/${id}`);
};

const editEvent = (id) => {
  router.push(`/dashboard/events/${id}/edit`);
};

const resetForm = () => {
  formData.value = {
    name: '',
    location: '',
    eventDate: '',
    primaryColor: '#4F46E5',
    secondaryColor: '#06B6D4',
    assignedUserId: '',
  };
};

const createEvent = async () => {
  creating.value = true;

  try {
    const eventData = { ...formData.value };
    // Only send assignedUserId if it's set
    if (!eventData.assignedUserId) {
      delete eventData.assignedUserId;
    }
    
    const event = await eventStore.createEvent(eventData);
    showCreateModal.value = false;
    router.push(`/dashboard/events/${event.id}/edit`);
  } catch (error) {
    console.error('Failed to create event:', error);
  } finally {
    creating.value = false;
  }
};

const confirmDelete = async (event) => {
  const confirmed = confirm(`Are you sure you want to delete "${event.name}"? This will delete all photos and cannot be undone!`);
  if (!confirmed) return;

  try {
    await eventStore.deleteEvent(event.id);
    // Refresh events list
    if (authStore.isAdmin) {
      await eventStore.fetchAllEvents();
    } else {
      await eventStore.fetchEvents();
    }
  } catch (error) {
    console.error('Failed to delete event:', error);
    alert('Failed to delete event: ' + (error.response?.data?.error || error.message));
  }
};

onMounted(async () => {
  // Wait for auth state to be fully initialized
  await authStore.initialize();

  // Small delay to ensure auth state is reactive
  await new Promise(resolve => setTimeout(resolve, 100));

  // Admin users fetch all events and photographers
  if (authStore.isAdmin) {
    await eventStore.fetchAllEvents({ limit: 50 });
    await eventStore.fetchPhotographers();
  } else {
    await eventStore.fetchEvents();
  }
});
</script>
