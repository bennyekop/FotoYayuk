<template>
  <div v-if="event" class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-4">
        <button
          class="p-2 text-gray-500 hover:text-gray-700 touch-target"
          @click="router.back()"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">Edit Event</h1>
          <p class="text-gray-600 mt-1">Customize your event landing page</p>
        </div>
      </div>
      <div class="flex gap-3">
        <Button
          v-if="authStore.isAdmin"
          variant="danger"
          :disabled="deleting"
          @click="deleteEvent"
        >
          <svg class="w-5 h-5" :class="{ 'animate-spin': deleting }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          {{ deleting ? 'Deleting...' : 'Delete Event' }}
        </Button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Editor Panel -->
      <div class="space-y-6">
        <!-- Basic Info -->
        <div class="card p-6">
          <h2 class="text-lg font-semibold text-gray-900 mb-4">Basic Information</h2>
          <form class="space-y-4">
            <Input
              v-model="formData.name"
              label="Event Name"
              placeholder="e.g., Smith Wedding 2024"
              :disabled="saving"
              @input="generateSlug"
            />

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">
                URL Slug
              </label>
              <div class="flex items-center gap-2">
                <Input
                  v-model="formData.slug"
                  :disabled="true"
                  class="flex-1 opacity-60"
                />
                <span class="text-xs text-gray-500 whitespace-nowrap">Auto-generated from name</span>
              </div>
              <p class="text-xs text-gray-500 mt-1">Your event URL: {{ baseUrl }}/{{ formData.slug }}</p>
            </div>

            <!-- Assign User (Admin Only) -->
            <div v-if="authStore.isAdmin">
              <label class="block text-sm font-medium text-gray-700 mb-1">
                Assign to Photographer
              </label>
              <select
                v-model="formData.assignedUserId"
                class="input-field w-full"
                :disabled="saving || loadingPhotographers"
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
              <p class="text-xs text-gray-500 mt-1">Assigned photographer can manage this event and all its photos</p>
            </div>

            <!-- Show assigned info for photographers -->
            <div v-else-if="event.assignedUser" class="p-3 bg-blue-50 rounded-lg">
              <p class="text-sm text-blue-800">
                <span class="font-medium">Assigned to:</span> {{ event.assignedUser.email }}
              </p>
            </div>

            <textarea
              v-model="formData.eventDescription"
              label="Description"
              placeholder="Describe your event..."
              rows="3"
              class="input-field w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200 outline-none resize-none"
              :disabled="saving"
            />

            <div class="grid grid-cols-2 gap-4">
              <Input
                v-model="formData.eventDate"
                type="date"
                label="Event Date"
                :disabled="saving"
              />
              <Input
                v-model="formData.location"
                label="Location"
                placeholder="e.g., Grand Hotel, NY"
                :disabled="saving"
              />
            </div>
          </form>
        </div>

        <!-- Branding -->
        <div class="card p-6">
          <h2 class="text-lg font-semibold text-gray-900 mb-4">Branding</h2>
          <div class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                  Primary Color
                </label>
                <div class="flex gap-2">
                  <input
                    v-model="formData.primaryColor"
                    type="color"
                    class="h-11 w-16 rounded-lg border border-gray-300 cursor-pointer"
                    :disabled="saving"
                  />
                  <input
                    v-model="formData.primaryColor"
                    type="text"
                    class="input-field flex-1"
                    placeholder="#4F46E5"
                    :disabled="saving"
                  />
                </div>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                  Secondary Color
                </label>
                <div class="flex gap-2">
                  <input
                    v-model="formData.secondaryColor"
                    type="color"
                    class="h-11 w-16 rounded-lg border border-gray-300 cursor-pointer"
                    :disabled="saving"
                  />
                  <input
                    v-model="formData.secondaryColor"
                    type="text"
                    class="input-field flex-1"
                    placeholder="#06B6D4"
                    :disabled="saving"
                  />
                </div>
              </div>
            </div>

            <!-- Logo Upload -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                Logo
              </label>
              <div
                class="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-primary transition-colors cursor-pointer"
                @click="$refs.logoInput.click()"
                @dragover.prevent
                @drop="handleDrop($event, 'logo')"
              >
                <input
                  ref="logoInput"
                  type="file"
                  accept="image/*"
                  class="hidden"
                  @change="handleFileSelect($event, 'logo')"
                />
                <img
                  v-if="formData.logoUrl"
                  :src="formData.logoUrl"
                  alt="Logo preview"
                  class="h-20 mx-auto object-contain"
                />
                <div v-else class="py-4">
                  <svg class="w-10 h-10 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p class="text-sm text-gray-500 mt-2">Click or drag to upload logo</p>
                </div>
              </div>
            </div>

            <!-- Hero Image Upload -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                Hero Image
              </label>
              <div
                class="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-primary transition-colors cursor-pointer"
                @click="$refs.heroInput.click()"
                @dragover.prevent
                @drop="handleDrop($event, 'hero')"
              >
                <input
                  ref="heroInput"
                  type="file"
                  accept="image/*"
                  class="hidden"
                  @change="handleFileSelect($event, 'hero')"
                />
                <div
                  v-if="formData.heroImageUrl"
                  class="aspect-video rounded-lg overflow-hidden"
                >
                  <img
                    :src="formData.heroImageUrl"
                    alt="Hero preview"
                    class="w-full h-full object-cover"
                  />
                </div>
                <div v-else class="py-8">
                  <svg class="w-10 h-10 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p class="text-sm text-gray-500 mt-2">Click or drag to upload hero image</p>
                  <p class="text-xs text-gray-400 mt-1">Recommended: 1920x600px</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex gap-3">
          <Button
            variant="outline"
            :disabled="saving"
            @click="router.back()"
          >
            Cancel
          </Button>
          <Button
            :loading="saving"
            @click="saveChanges"
          >
            Save Changes
          </Button>
        </div>
      </div>

      <!-- Live Preview Panel -->
      <div class="lg:sticky lg:top-6 space-y-4">
        <h2 class="text-lg font-semibold text-gray-900">Live Preview</h2>
        <div
          class="card overflow-hidden"
          :style="{ backgroundColor: formData.primaryColor + '15' }"
        >
          <!-- Preview Hero -->
          <div class="aspect-video sm:aspect-[21/9] relative">
            <img
              v-if="formData.heroImageUrl"
              :src="formData.heroImageUrl"
              alt="Hero preview"
              class="w-full h-full object-cover"
            />
            <div
              v-else
              class="w-full h-full flex items-center justify-center"
              :style="{ backgroundColor: formData.primaryColor + '30' }"
            >
              <svg class="w-20 h-20 opacity-30" :style="{ color: formData.primaryColor }" fill="currentColor" viewBox="0 0 24 24">
                <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
              </svg>
            </div>
            <div
              v-if="formData.logoUrl"
              class="absolute top-4 left-4 bg-white/90 backdrop-blur-sm p-3 rounded-lg shadow-lg"
            >
              <img :src="formData.logoUrl" alt="Logo" class="h-10 w-auto object-contain" />
            </div>
          </div>

          <!-- Preview Content -->
          <div class="p-6">
            <h1
              class="text-2xl font-bold"
              :style="{ color: formData.primaryColor }"
            >
              {{ formData.name || 'Event Name' }}
            </h1>
            <p class="text-gray-600 mt-2">
              {{ formData.eventDescription || 'Event description will appear here...' }}
            </p>
            <div class="flex flex-wrap gap-4 mt-4 text-sm text-gray-600">
              <div v-if="formData.eventDate" class="flex items-center gap-2">
                <svg class="w-5 h-5" :style="{ color: formData.secondaryColor }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {{ formatDate(formData.eventDate) }}
              </div>
              <div v-if="formData.location" class="flex items-center gap-2">
                <svg class="w-5 h-5" :style="{ color: formData.secondaryColor }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                {{ formData.location }}
              </div>
            </div>
            <div class="flex gap-2 mt-6">
              <button
                class="px-6 py-3 rounded-lg text-white font-medium"
                :style="{ backgroundColor: formData.primaryColor }"
              >
                Find My Photos
              </button>
              <button
                class="px-6 py-3 rounded-lg font-medium border-2"
                :style="{ borderColor: formData.primaryColor, color: formData.primaryColor }"
              >
                View All Photos
              </button>
            </div>
          </div>
        </div>

        <!-- Color Preview -->
        <div class="card p-4">
          <h3 class="text-sm font-medium text-gray-700 mb-3">Color Palette</h3>
          <div class="flex gap-4">
            <div>
              <div
                class="w-16 h-16 rounded-lg shadow-sm"
                :style="{ backgroundColor: formData.primaryColor }"
              />
              <p class="text-xs text-gray-500 mt-1 text-center">{{ formData.primaryColor }}</p>
            </div>
            <div>
              <div
                class="w-16 h-16 rounded-lg shadow-sm"
                :style="{ backgroundColor: formData.secondaryColor }"
              />
              <p class="text-xs text-gray-500 mt-1 text-center">{{ formData.secondaryColor }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div v-else class="flex justify-center py-12">
    <LoadingSpinner size="lg" text="Loading event..." />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import { useEventStore } from '@/stores/event.store';
import Button from '@/components/common/Button.vue';
import Input from '@/components/common/Input.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const eventStore = useEventStore();

const saving = ref(false);
const deleting = ref(false);
const loadingPhotographers = ref(false);
const logoInput = ref(null);
const heroInput = ref(null);
const baseUrl = window.location.origin;

const formData = ref({
  name: '',
  slug: '',
  eventDescription: '',
  eventDate: '',
  location: '',
  primaryColor: '#4F46E5',
  secondaryColor: '#06B6D4',
  logoUrl: '',
  heroImageUrl: '',
  assignedUserId: '',
});

const event = computed(() => eventStore.currentEvent);

// Slugify function
const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')     // Replace spaces with -
    .replace(/[^\w-]+/g, '')  // Remove all non-word chars
    .replace(/--+/g, '-')     // Replace multiple - with single -
    .replace(/^-+/, '')       // Trim - from start
    .replace(/-+$/, '');      // Trim - from end
};

// Auto-generate slug from name
const generateSlug = () => {
  if (formData.value.name) {
    formData.value.slug = slugify(formData.value.name);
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

const handleFileSelect = async (e, type) => {
  const file = e.target.files?.[0];
  if (!file || !event.value) return;

  try {
    const result = await eventStore.uploadAsset(event.value.id, type, file);
    // The backend returns the full S3 URL or local path
    if (type === 'logo') {
      formData.value.logoUrl = result.logoUrl || result.event?.logoUrl;
      // Force reactivity update
      formData.value = { ...formData.value };
    } else {
      formData.value.heroImageUrl = result.heroImageUrl || result.event?.heroImageUrl;
      // Force reactivity update
      formData.value = { ...formData.value };
    }
  } catch (error) {
    console.error('Upload failed:', error);
    alert('Upload failed: ' + (error.response?.data?.error || error.message));
  }
};

const handleDrop = async (e, type) => {
  e.preventDefault();
  const file = e.dataTransfer.files?.[0];
  if (!file || !event.value) return;

  try {
    const result = await eventStore.uploadAsset(event.value.id, type, file);
    // The backend returns the full S3 URL or local path
    if (type === 'logo') {
      formData.value.logoUrl = result.logoUrl || result.event?.logoUrl;
      // Force reactivity update
      formData.value = { ...formData.value };
    } else {
      formData.value.heroImageUrl = result.heroImageUrl || result.event?.heroImageUrl;
      // Force reactivity update
      formData.value = { ...formData.value };
    }
  } catch (error) {
    console.error('Upload failed:', error);
    alert('Upload failed: ' + (error.response?.data?.error || error.message));
  }
};

const saveChanges = async () => {
  if (!event.value) return;

  saving.value = true;
  try {
    const updateData = {
      name: formData.value.name,
      eventDescription: formData.value.eventDescription,
      eventDate: formData.value.eventDate,
      location: formData.value.location,
      primaryColor: formData.value.primaryColor,
      secondaryColor: formData.value.secondaryColor,
    };
    
    // Only include assignedUserId if admin and it's set
    if (authStore.isAdmin && formData.value.assignedUserId) {
      updateData.assignedUserId = formData.value.assignedUserId;
    } else if (authStore.isAdmin && !formData.value.assignedUserId) {
      updateData.assignedUserId = null; // Allow admin to unassign
    }
    
    await eventStore.updateEvent(event.value.id, updateData);
    
    // Refresh event data
    await eventStore.fetchEvent(event.value.id);
    
    router.back();
  } catch (error) {
    console.error('Save failed:', error);
    alert('Save failed: ' + (error.response?.data?.error || error.message));
  } finally {
    saving.value = false;
  }
};

const deleteEvent = async () => {
  if (!event.value) return;

  const confirmed = confirm(`Are you sure you want to delete "${event.value.name}"? This will delete all photos and cannot be undone!`);
  if (!confirmed) return;

  deleting.value = true;
  try {
    await eventStore.deleteEvent(event.value.id);
    router.push('/dashboard/events');
  } catch (error) {
    console.error('Delete failed:', error);
    alert('Failed to delete event: ' + (error.response?.data?.error || error.message));
  } finally {
    deleting.value = false;
  }
};

const loadPhotographers = async () => {
  if (authStore.isAdmin && eventStore.photographers.length === 0) {
    loadingPhotographers.value = true;
    try {
      await eventStore.fetchPhotographers();
    } catch (error) {
      console.error('Failed to load photographers:', error);
    } finally {
      loadingPhotographers.value = false;
    }
  }
};

watch(
  () => event.value,
  (newEvent) => {
    if (newEvent) {
      formData.value = {
        name: newEvent.name || '',
        slug: newEvent.slug || '',
        eventDescription: newEvent.eventDescription || '',
        eventDate: newEvent.eventDate ? new Date(newEvent.eventDate).toISOString().split('T')[0] : '',
        location: newEvent.location || '',
        primaryColor: newEvent.primaryColor || '#4F46E5',
        secondaryColor: newEvent.secondaryColor || '#06B6D4',
        logoUrl: newEvent.logoUrl || '',
        heroImageUrl: newEvent.heroImageUrl || '',
        assignedUserId: newEvent.assignedUserId || '',
      };
    }
  },
  { immediate: true }
);

onMounted(async () => {
  await authStore.initialize();
  await loadPhotographers();
  
  if (route.params.id) {
    await eventStore.fetchEvent(route.params.id);
  }
});
</script>
