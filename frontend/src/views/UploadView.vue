<template>
  <div class="space-y-6">
    <!-- Header -->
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
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">Upload Photos</h1>
        <p class="text-gray-600 mt-1">
          {{ event?.name || 'Select an event' }}
        </p>
      </div>
    </div>

    <!-- Event Selector (if no event selected) -->
    <div v-if="!selectedEventId" class="card p-6">
      <h2 class="text-lg font-semibold text-gray-900 mb-4">Select Event</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <button
          v-for="e in eventStore.events"
          :key="e.id"
          :class="[
            'card p-4 text-left hover:ring-2 hover:ring-primary transition-all',
            selectedEventId === e.id ? 'ring-2 ring-primary' : '',
          ]"
          @click="selectedEventId = e.id"
        >
          <div class="flex items-center gap-3">
            <div
              class="w-12 h-12 rounded-lg flex items-center justify-center"
              :style="{ backgroundColor: e.primaryColor + '20' }"
            >
              <svg class="w-6 h-6" :style="{ color: e.primaryColor }" fill="currentColor" viewBox="0 0 24 24">
                <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
              </svg>
            </div>
            <div>
              <p class="font-medium text-gray-900">{{ e.name }}</p>
              <p class="text-sm text-gray-500">{{ e._count?.photos || 0 }} photos</p>
            </div>
          </div>
        </button>
      </div>
    </div>

    <!-- Upload Area -->
    <template v-else>
      <!-- Drop Zone -->
      <div
        :class="[
          'border-2 border-dashed rounded-xl p-8 sm:p-12 text-center transition-all',
          isDragging
            ? 'border-primary bg-primary/5 scale-[1.02]'
            : 'border-gray-300 hover:border-primary hover:bg-gray-50',
          isUploading ? 'opacity-50 pointer-events-none' : '',
        ]"
        @dragover.prevent="isDragging = true"
        @dragleave="isDragging = false"
        @drop.prevent="handleDrop"
      >
        <input
          ref="fileInput"
          type="file"
          accept="image/*"
          multiple
          class="hidden"
          @change="handleFileSelect"
        />

        <svg
          class="w-16 h-16 mx-auto text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>

        <h3 class="text-lg font-medium text-gray-900 mt-4">
          {{ isDragging ? 'Drop photos here' : 'Drag & drop photos here' }}
        </h3>
        <p class="text-gray-500 mt-2">
          or <button class="text-primary hover:underline" @click="$refs.fileInput?.click()">browse files</button>
        </p>
        <p class="text-sm text-gray-400 mt-2">
          Supports: JPEG, PNG, GIF, WebP • Max 50MB per file • Max 100 photos per upload
        </p>
      </div>

      <!-- Selected Files -->
      <div v-if="selectedFiles.length > 0" class="card p-6">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h3 class="font-semibold text-gray-900">
              {{ selectedFiles.length }} file(s) selected
            </h3>
            <p v-if="selectedFiles.length > 100" class="text-sm text-red-600 mt-1">
              Maximum 100 photos allowed per upload. Please remove {{ selectedFiles.length - 100 }} photo(s).
            </p>
            <p v-else-if="selectedFiles.length > 80" class="text-sm text-yellow-600 mt-1">
              {{ 100 - selectedFiles.length }} more photos allowed
            </p>
          </div>
          <button
            class="text-sm text-red-600 hover:text-red-700"
            @click="selectedFiles = []"
            :disabled="isUploading"
          >
            Clear all
          </button>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 mb-4">
          <div
            v-for="(file, index) in selectedFiles.slice(0, 24)"
            :key="index"
            class="aspect-square relative rounded-lg overflow-hidden bg-gray-100"
          >
            <img
              :src="file.preview"
              :alt="file.name"
              class="w-full h-full object-cover"
            />
            <button
              class="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
              @click="removeFile(index)"
              :disabled="isUploading"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div v-if="selectedFiles.length > 24" class="text-center text-sm text-gray-500 mb-4">
          +{{ selectedFiles.length - 24 }} more files
        </div>

        <!-- Progress Bar -->
        <div v-if="isUploading" class="mb-4">
          <ProgressBar
            :percentage="uploadProgress"
            :label="`Uploading ${uploadedCount}/${selectedFiles.length} files`"
            :status="uploadStatus"
          />
        </div>

        <!-- Action Buttons -->
        <div class="flex gap-3">
          <Button
            variant="outline"
            :disabled="isUploading"
            @click="selectedEventId = null"
          >
            Change Event
          </Button>
          <Button
            :loading="isUploading"
            :disabled="selectedFiles.length === 0 || selectedFiles.length > 100"
            @click="uploadFiles"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Upload {{ selectedFiles.length }} Photo{{ selectedFiles.length !== 1 ? 's' : '' }}
          </Button>
        </div>
      </div>

      <!-- Processing Status -->
      <div v-if="processingStatus || photoStore.photos.length > 0" class="card p-6">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h3 class="font-semibold text-gray-900">Uploaded Photos</h3>
            <div v-if="processingStatus?.provider" class="flex items-center gap-2 mt-1">
              <span class="text-xs text-gray-500">Processing with:</span>
              <span
                :class="[
                  'px-2 py-1 rounded text-xs font-medium',
                  processingStatus.provider === 'aws' ? 'bg-orange-100 text-orange-800' :
                  processingStatus.provider === 'faceplusplus' ? 'bg-purple-100 text-purple-800' :
                  processingStatus.provider === 'luxand' ? 'bg-blue-100 text-blue-800' :
                  processingStatus.provider === 'hybrid' ? 'bg-green-100 text-green-800' :
                  'bg-gray-100 text-gray-800'
                ]"
              >
                {{ processingStatus.provider === 'aws' ? '☁️ AWS Rekognition' :
                  processingStatus.provider === 'faceplusplus' ? '☁️ Face++ Cloud' :
                  processingStatus.provider === 'luxand' ? '☁️ Luxand Cloud' :
                  processingStatus.provider === 'hybrid' ? '🔄 Hybrid (Cloud + CPU)' :
                  '💻 CPU Only' }}
              </span>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button
              v-if="photoStore.photos.length > 0 || (processingStatus && processingStatus.total > 0)"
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
              @click="refreshStatus"
            >
              <svg class="w-5 h-5" :class="{ 'animate-spin': refreshing }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div class="text-center">
            <p class="text-2xl font-bold text-gray-900">{{ processingStatus.total }}</p>
            <p class="text-sm text-gray-500">Total</p>
          </div>
          <div class="text-center">
            <p class="text-2xl font-bold text-yellow-600">{{ processingStatus.pending }}</p>
            <p class="text-sm text-gray-500">Pending</p>
          </div>
          <div class="text-center">
            <p class="text-2xl font-bold text-blue-600">{{ processingStatus.processing }}</p>
            <p class="text-sm text-gray-500">Processing</p>
          </div>
          <div class="text-center">
            <p class="text-2xl font-bold text-green-600">{{ processingStatus.processed }}</p>
            <p class="text-sm text-gray-500">Processed</p>
          </div>
          <div class="text-center">
            <p class="text-2xl font-bold text-red-600">{{ processingStatus.failed }}</p>
            <p class="text-sm text-gray-500">Failed</p>
          </div>
        </div>

        <div class="mt-4">
          <ProgressBar
            :percentage="processingStatus.progress"
            :show-label="false"
          />
          <p class="text-sm text-gray-500 mt-2 text-center">
            {{ processingStatus.progress }}% of photos processed with face recognition
          </p>
        </div>

        <div v-if="processingStatus.failed > 0" class="mt-4">
          <Button variant="outline" size="sm" @click="retryFailed">
            Retry Failed Photos
          </Button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useEventStore } from '@/stores/event.store';
import { usePhotoStore } from '@/stores/photo.store';
import Button from '@/components/common/Button.vue';
import ProgressBar from '@/components/common/ProgressBar.vue';

const router = useRouter();
const route = useRoute();
const eventStore = useEventStore();
const photoStore = usePhotoStore();

const selectedEventId = ref(route.params.id || null);
const selectedFiles = ref([]);
const isDragging = ref(false);
const isUploading = ref(false);
const uploadProgress = ref(0);
const uploadedCount = ref(0);
const uploadStatus = ref('');
const processingStatus = ref(null);
const refreshing = ref(false);
const deletingAll = ref(false);

const event = computed(() => eventStore.currentEvent);
const selectedEvent = computed(() => 
  eventStore.events.find(e => e.id === selectedEventId.value)
);

const handleFileSelect = (e) => {
  const files = Array.from(e.target.files || []);
  addFiles(files);
  e.target.value = '';
};

const handleDrop = (e) => {
  isDragging.value = false;
  const files = Array.from(e.dataTransfer.files || []).filter(f => f.type.startsWith('image/'));
  addFiles(files);
};

const addFiles = (files) => {
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      selectedFiles.value.push({
        file,
        name: file.name,
        size: file.size,
        preview: e.target?.result,
      });
    };
    reader.readAsDataURL(file);
  });
};

const removeFile = (index) => {
  selectedFiles.value.splice(index, 1);
};

const uploadFiles = async () => {
  if (!selectedEventId.value || selectedFiles.value.length === 0) return;

  isUploading.value = true;
  uploadProgress.value = 0;
  uploadedCount.value = 0;

  try {
    const files = selectedFiles.value.map(f => f.file);
    await photoStore.uploadPhotos(selectedEventId.value, files, (progress) => {
      uploadProgress.value = progress;
      uploadedCount.value = Math.round((progress / 100) * files.length);
    });

    uploadStatus.value = 'Upload complete! Processing...';
    selectedFiles.value = [];

    // Refresh status
    await refreshStatus();

    // Start polling for processing status updates
    startPolling();
  } catch (error) {
    console.error('Upload failed:', error);
    const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message || 'Upload failed. Please try again.';
    uploadStatus.value = `Upload failed: ${errorMessage}`;
  } finally {
    isUploading.value = false;
  }
};

const refreshStatus = async () => {
  if (!selectedEventId.value) return;

  refreshing.value = true;
  try {
    processingStatus.value = await photoStore.fetchProcessingStatus(selectedEventId.value);
  } catch (error) {
    console.error('Failed to fetch status:', error);
  } finally {
    refreshing.value = false;
  }
};

// Polling for processing status updates
let pollingInterval = null;

const startPolling = () => {
  // Clear any existing polling
  if (pollingInterval) {
    clearInterval(pollingInterval);
  }
  
  // Poll every 2 seconds
  pollingInterval = setInterval(async () => {
    await refreshStatus();
    
    // Stop polling if all photos are processed or failed
    if (processingStatus.value && 
        processingStatus.value.processed + processingStatus.value.failed === processingStatus.value.total) {
      stopPolling();
    }
  }, 2000);
};

const stopPolling = () => {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
  }
};

const retryFailed = async () => {
  if (!selectedEventId.value) return;

  try {
    await photoStore.retryFailedPhotos(selectedEventId.value);
    await refreshStatus();
    startPolling();
  } catch (error) {
    console.error('Retry failed:', error);
  }
};

const deleteAllPhotos = async () => {
  if (!selectedEventId.value) return;

  const totalPhotos = photoStore.photos.length || processingStatus.value?.total || 0;
  const confirmed = confirm(`Are you sure you want to delete ALL ${totalPhotos} photos from this event? This will delete photos from S3 storage and cannot be undone!`);

  if (!confirmed) return;

  deletingAll.value = true;

  try {
    // Use photos from store if available, otherwise fetch them
    let photos = photoStore.photos;
    if (photos.length === 0) {
      const allPhotos = await photoStore.fetchPhotos(selectedEventId.value);
      photos = allPhotos.data?.photos || [];
    }

    // Delete in batches to avoid overwhelming the server
    for (const photo of photos) {
      try {
        await photoStore.deletePhoto(photo.id);
      } catch (err) {
        console.error(`Failed to delete photo ${photo.id}:`, err);
      }
    }

    // Clear the photo store
    photoStore.clearPhotos();

    // Refresh status
    await refreshStatus();
    alert('All photos deleted successfully!');
  } catch (error) {
    console.error('Delete all failed:', error);
    alert('Failed to delete some photos. Please try again.');
  } finally {
    deletingAll.value = false;
  }
};

// Watch for event selection
const loadEvent = async () => {
  if (selectedEventId.value) {
    await eventStore.fetchEvent(selectedEventId.value);
    await photoStore.fetchPhotos(selectedEventId.value);
    await refreshStatus();
  }
};

onMounted(async () => {
  await eventStore.fetchEvents();
  loadEvent();
});

onUnmounted(() => {
  stopPolling();
});
</script>
