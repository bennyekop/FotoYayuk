<template>
  <div
    v-if="event"
    class="min-h-screen flex flex-col"
    :style="{ '--event-primary': event.primaryColor, '--event-secondary': event.secondaryColor }"
  >
    <!-- Header -->
    <div class="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div class="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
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
          <h1 class="text-lg font-semibold text-gray-900 truncate max-w-[200px]">
            {{ event.name }}
          </h1>
        </div>
        <div class="w-10" /> <!-- Spacer for centering -->
      </div>
    </div>

    <!-- Main Content -->
    <div class="flex-1 flex flex-col">
      <!-- Camera View -->
      <div v-if="!capturedImage" class="flex-1 flex flex-col">
        <div class="flex-1 relative bg-black overflow-hidden">
          <video
            ref="videoRef"
            autoplay
            playsinline
            class="absolute inset-0 w-full h-full object-cover"
            style="image-rendering: -webkit-optimize-contrast; image-rendering: crisp;"
          />
          <canvas ref="canvasRef" class="hidden" />

          <!-- Viewfinder Overlay -->
          <div class="absolute inset-0 flex items-center justify-center">
            <div class="w-80 h-80 sm:w-96 sm:h-96 border-2 border-white/70 rounded-full relative">
              <div class="absolute -top-10 left-0 right-0 text-center text-white text-sm">
                Position your face in the circle
              </div>
              <div
                class="absolute inset-0 rounded-full border-4"
                :class="isGoodLighting ? 'border-green-400' : 'border-yellow-400'"
              />
            </div>
          </div>

          <!-- Countdown Status -->
          <div class="absolute top-8 left-0 right-0 text-center">
            <div v-if="capturing" class="inline-flex items-center gap-2 px-4 py-2 bg-green-500/90 text-white rounded-full text-sm animate-pulse">
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
              </svg>
              Capturing...
            </div>
            <div v-else class="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/90 text-white rounded-full text-sm">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Get ready - photo in <span class="font-bold">3</span> seconds
            </div>
          </div>

          <!-- Lighting Warning -->
          <div
            v-if="!isGoodLighting && !cameraError"
            class="absolute bottom-32 left-0 right-0 text-center"
          >
            <span class="inline-flex items-center gap-2 px-4 py-2 bg-yellow-500/90 text-white rounded-full text-sm">
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
              </svg>
              Move to a brighter area for better results
            </span>
          </div>

          <!-- Camera Error -->
          <div
            v-if="cameraError"
            class="absolute inset-0 flex items-center justify-center bg-black/80"
          >
            <div class="text-center text-white p-6">
              <svg class="w-16 h-16 mx-auto mb-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <p class="text-lg font-medium">{{ cameraError }}</p>
              <button
                class="mt-4 px-6 py-2 bg-white text-black rounded-full font-medium"
                @click="startCamera"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>

        <!-- Instructions -->
        <div class="p-6 bg-white safe-area-bottom">
          <div class="text-center">
            <p class="text-sm text-gray-600">
              <svg class="w-5 h-5 inline mr-2 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
              </svg>
              Photo will be captured automatically when your face is detected
            </p>
            <p class="text-xs text-gray-500 mt-2">
              Tip: Look directly at the camera and ensure good lighting
            </p>
          </div>
        </div>
      </div>

      <!-- Preview & Processing -->
      <div v-else class="flex-1 flex flex-col p-6">
        <div class="flex-1 flex flex-col items-center justify-center">
          <!-- Captured Image Preview -->
          <div class="relative w-full max-w-sm aspect-[3/4] rounded-2xl overflow-hidden shadow-xl mb-6">
            <img
              :src="capturedImage"
              alt="Captured selfie"
              class="w-full h-full object-cover"
            />
          </div>

          <!-- Processing State -->
          <div v-if="searching" class="text-center">
            <div class="relative w-20 h-20 mx-auto mb-4">
              <div
                class="absolute inset-0 rounded-full border-4 border-gray-200"
              />
              <div
                class="absolute inset-0 rounded-full border-4 border-t-primary animate-spin"
                :style="{ borderColor: event.primaryColor + ' transparent transparent transparent' }"
              />
            </div>
            <h2 class="text-xl font-semibold text-gray-900 mb-2">Finding Your Photos</h2>
            <p class="text-gray-600">Our AI is scanning {{ photoCount }} photos...</p>
          </div>

          <!-- Results -->
          <div v-else-if="searchResults" class="text-center w-full">
            <div
              v-if="searchResults.matches.length > 0"
              class="mb-6"
            >
              <div class="inline-flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-full mb-4">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
                <span class="font-medium">Found {{ searchResults.matches.length }} photos of you!</span>
              </div>
            </div>

            <div v-else class="mb-6">
              <div class="inline-flex items-center gap-2 px-4 py-2 bg-yellow-100 text-yellow-700 rounded-full mb-4">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span class="font-medium">No matches found</span>
              </div>
              <p class="text-gray-600 mb-4">Try taking another photo with better lighting</p>
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="space-y-3 mt-auto">
          <button
            v-if="searchResults && searchResults.matches.length > 0"
            class="w-full btn-primary py-4 text-lg"
            :style="{ backgroundColor: event.primaryColor }"
            @click="viewMatches"
          >
            <svg class="w-6 h-6 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
            View My Photos
          </button>

          <button
            class="w-full btn-outline py-4"
            :style="{ borderColor: event.primaryColor, color: event.primaryColor }"
            @click="retakePhoto"
          >
            <svg class="w-5 h-5 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Retake
          </button>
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
      <p class="text-gray-600 mt-2">This event may have been removed.</p>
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
const photoCount = ref(0);

const videoRef = ref(null);
const canvasRef = ref(null);
const streamRef = ref(null);

const capturedImage = ref(null);
const searching = ref(false);
const searchResults = ref(null);
const cameraError = ref('');
const isGoodLighting = ref(true);
const faceDetected = ref(false);
const capturing = ref(false);

const eventId = computed(() => event.value?.id);

const startCamera = async () => {
  cameraError.value = '';

  try {
    // Stop any existing stream
    if (streamRef.value) {
      streamRef.value.getTracks().forEach(track => track.stop());
      streamRef.value = null;
    }

    // Check if browser supports camera API
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Camera API not supported in this browser');
    }

    // Check for HTTPS or localhost
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      console.warn('Camera requires HTTPS or localhost');
    }

    // Request highest quality camera with multiple fallback options
    const constraints = {
      video: {
        facingMode: 'user',
        width: { ideal: 1920, min: 1280 },
        height: { ideal: 1080, min: 720 },
        frameRate: { ideal: 30, min: 15 },
      },
      audio: false,
    };

    const stream = await navigator.mediaDevices.getUserMedia(constraints);

    streamRef.value = stream;

    // Get actual video track settings for debugging
    const videoTrack = stream.getVideoTracks()[0];
    const settings = videoTrack.getSettings();
    console.log('Camera settings:', settings);

    // Wait for video element to be ready
    if (videoRef.value) {
      videoRef.value.srcObject = stream;
      await new Promise((resolve) => {
        videoRef.value.onloadedmetadata = () => {
          videoRef.value.play().then(resolve).catch(err => {
            console.error('Video play error:', err);
            resolve();
          });
        };
      });
    }

    // Simple lighting detection
    checkLighting();
  } catch (err) {
    console.error('Camera error:', err);

    let errorMessage = 'Unable to access camera. ';

    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      errorMessage = 'Camera access denied. Please allow camera permissions in your browser settings, then try again.';
    } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      errorMessage = 'No camera found. Please connect a camera and try again.';
    } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
      errorMessage = 'Camera is being used by another application. Please close other apps using the camera and try again.';
    } else if (err.name === 'OverconstrainedError') {
      errorMessage = 'Camera does not support the requested settings. Trying with default settings...';
      // Try with minimal settings
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.value = fallbackStream;
        if (videoRef.value) {
          videoRef.value.srcObject = fallbackStream;
        }
        cameraError.value = '';
        return;
      } catch (fallbackErr) {
        console.error('Fallback camera error:', fallbackErr);
      }
    }
    
    cameraError.value = errorMessage;
  }
};

let faceCheckInterval = null;

const checkLighting = () => {
  // Simple brightness check using canvas
  if (!videoRef.value || !canvasRef.value) return;

  const canvas = canvasRef.value;
  const video = videoRef.value;
  const ctx = canvas.getContext('2d');

  canvas.width = 100;
  canvas.height = 100;

  const checkInterval = setInterval(() => {
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      ctx.drawImage(video, 0, 0, 100, 100);
      const imageData = ctx.getImageData(0, 0, 100, 100);
      const data = imageData.data;

      let brightness = 0;
      for (let i = 0; i < data.length; i += 4) {
        brightness += (data[i] + data[i + 1] + data[i + 2]) / 3;
      }
      brightness /= (data.length / 4);

      isGoodLighting.value = brightness > 80;
      clearInterval(checkInterval);
    }
  }, 100);

  // Start auto face detection and capture
  startAutoCapture();
};

const startAutoCapture = () => {
  if (faceCheckInterval) {
    clearInterval(faceCheckInterval);
  }

  // Auto-capture after 3 seconds to give user time to prepare
  faceCheckInterval = setTimeout(() => {
    if (!capturing.value && !capturedImage.value) {
      capturing.value = true;
      capturePhoto();
      capturing.value = false;
    }
  }, 3000);
};

const capturePhoto = () => {
  if (!videoRef.value || !canvasRef.value) return;

  const video = videoRef.value;
  const canvas = canvasRef.value;

  // Set canvas to full video resolution
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const ctx = canvas.getContext('2d');

  // Improve image quality
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Mirror the image for selfie camera
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0);

  // Capture as high-quality JPEG (95% quality)
  capturedImage.value = canvas.toDataURL('image/jpeg', 0.95);

  console.log('Captured image resolution:', canvas.width, 'x', canvas.height);

  // Search for matching photos
  performSearch();
};

const performSearch = async () => {
  console.log('%c\n========================================', 'color: #4F46E5; font-weight: bold; font-size: 12px;');
  console.log('%c🔍 FACE SCAN - SEARCH INITIATED', 'color: #4F46E5; font-weight: bold; font-size: 12px;');
  console.log('%c========================================\n', 'color: #4F46E5; font-weight: bold; font-size: 12px;');
  console.log('%c📍 Event ID:%c ' + eventId.value, 'color: #6B7280;', 'color: #000; font-weight: bold;');
  console.log('%c📸 Captured image:%c ' + (capturedImage.value?.length || 0) + ' chars', 'color: #6B7280;', 'color: #000; font-weight: bold;');
  console.log('%c⏳ Searching for matches...', 'color: #10B981; font-weight: bold;');
  
  if (!eventId.value) {
    console.error('ERROR: No event ID');
    searchResults.value = { matches: [], total: 0, error: 'No event ID' };
    searching.value = false;
    return;
  }

  if (!capturedImage.value) {
    console.error('ERROR: No captured image');
    searchResults.value = { matches: [], total: 0, error: 'No image captured' };
    searching.value = false;
    return;
  }

  searching.value = true;

  try {
    console.log('%cCalling search API...', 'color: #6B7280;');
    searchResults.value = await searchService.searchBySelfie(
      eventId.value,
      capturedImage.value
    );
    
    // Log provider information from response
    console.log('%c\n✅ SEARCH RESULTS', 'color: #10B981; font-weight: bold; font-size: 12px;');
    console.log('%c📊 Total Matches:%c ' + searchResults.value.total, 'color: #6B7280;', 'color: #000; font-weight: bold;');
    console.log('%c🔧 Method Used:%c ' + (searchResults.value.method || 'unknown'), 'color: #6B7280;', 'color: #000; font-weight: bold;');
    
    if (searchResults.value.matches && searchResults.value.matches.length > 0) {
      const confidences = searchResults.value.matches.map(m => m.confidence);
      const minConf = Math.round(Math.min(...confidences) * 100);
      const maxConf = Math.round(Math.max(...confidences) * 100);
      console.log('%c📈 Confidence Range:%c ' + minConf + '% - ' + maxConf + '%', 'color: #6B7280;', 'color: #000; font-weight: bold;');
    } else {
      console.log('%c📈 Confidence Range:%c N/A', 'color: #6B7280;', 'color: #000; font-weight: bold;');
    }
    
    console.log('%c========================================\n', 'color: #4F46E5; font-weight: bold; font-size: 12px;');
    
  } catch (error) {
    console.error('%c\n❌ SEARCH ERROR', 'color: #EF4444; font-weight: bold; font-size: 12px;');
    console.error('Error:', error.message);
    console.error('Error details:', error.response?.data);
    console.log('%c========================================\n', 'color: #EF4444; font-weight: bold; font-size: 12px;');
    searchResults.value = { matches: [], total: 0, error: error.message };
  } finally {
    searching.value = false;
  }
};

const retakePhoto = async () => {
  capturedImage.value = null;
  searchResults.value = null;
  faceDetected.value = false;
  capturing.value = false;

  // Stop face detection interval
  if (faceCheckInterval) {
    clearInterval(faceCheckInterval);
    faceCheckInterval = null;
  }

  // Stop current stream
  if (streamRef.value) {
    streamRef.value.getTracks().forEach(track => track.stop());
    streamRef.value = null;
  }

  // Clear video source
  if (videoRef.value) {
    videoRef.value.srcObject = null;
  }

  // Restart camera
  await startCamera();
};

const viewMatches = () => {
  // Store matches in sessionStorage for gallery to use
  if (searchResults.value?.matches) {
    sessionStorage.setItem('matchedPhotos', JSON.stringify(searchResults.value.matches));
  }
  router.push(`/${route.params.slug}/gallery?filter=matches`);
};

const goBack = () => {
  router.push(`/${route.params.slug}`);
};

const loadEvent = async () => {
  loading.value = true;
  try {
    event.value = await searchService.getPublicEvent(route.params.slug);

    if (event.value) {
      const photosData = await searchService.getPublicEventPhotos(route.params.slug, { limit: 1 });
      photoCount.value = photosData.data.pagination.total;
      
      // Log event and provider info
      console.log('\n%c========================================', 'color: #4F46E5; font-weight: bold; font-size: 12px;');
      console.log('%c🎉 EVENT LOADED', 'color: #4F46E5; font-weight: bold; font-size: 12px;');
      console.log('%c========================================', 'color: #4F46E5; font-weight: bold; font-size: 12px;');
      console.log('%c📍 Event Name:', event.value.name, 'color: #6B7280;');
      console.log('%c📊 Total Photos:', photoCount.value, 'color: #6B7280;');
      console.log('%c🎨 Primary Color:', event.value.primaryColor, 'color: #6B7280;');
      console.log('========================================\n', 'color: #4F46E5;');
    }
  } catch (error) {
    console.error('Failed to load event:', error);
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadEvent();
  startCamera();
});

onUnmounted(() => {
  // Stop face detection interval
  if (faceCheckInterval) {
    clearInterval(faceCheckInterval);
    faceCheckInterval = null;
  }

  // Stop camera stream
  if (streamRef.value) {
    streamRef.value.getTracks().forEach(track => track.stop());
    streamRef.value = null;
  }
});
</script>
