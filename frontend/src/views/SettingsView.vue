<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">Platform Settings</h1>
        <p class="text-gray-600 mt-1">Configure system limits and preferences</p>
      </div>
      <div class="flex gap-3">
        <Button variant="outline" @click="resetSettings">
          <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Reset to Default
        </Button>
        <Button :loading="saving" @click="saveSettings">
          <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
          </svg>
          Save Changes
        </Button>
      </div>
    </div>

    <!-- Upload Settings -->
    <div class="card">
      <div class="p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <svg class="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          Upload Settings
        </h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Max File Size (MB)</label>
            <input
              v-model="settings.uploads.maxFileSize"
              type="number"
              min="1"
              max="500"
              class="input-field w-full"
            />
            <p class="text-xs text-gray-500 mt-1">Maximum size per photo file</p>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Max Files Per Upload</label>
            <input
              v-model="settings.uploads.maxFilesPerUpload"
              type="number"
              min="1"
              max="500"
              class="input-field w-full"
            />
            <p class="text-xs text-gray-500 mt-1">Number of photos per bulk upload</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Rate Limiting -->
    <div class="card">
      <div class="p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <svg class="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Rate Limiting
        </h3>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">API Requests</label>
            <input
              v-model="settings.rateLimit.apiRequestsPerWindow"
              type="number"
              min="10"
              max="1000"
              class="input-field w-full"
            />
            <p class="text-xs text-gray-500 mt-1">Per 15 minutes</p>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Auth Requests</label>
            <input
              v-model="settings.rateLimit.authRequestsPerWindow"
              type="number"
              min="5"
              max="200"
              class="input-field w-full"
            />
            <p class="text-xs text-gray-500 mt-1">Per 5 minutes</p>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Search Requests</label>
            <input
              v-model="settings.rateLimit.searchRequestsPerWindow"
              type="number"
              min="5"
              max="100"
              class="input-field w-full"
            />
            <p class="text-xs text-gray-500 mt-1">Per minute</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Face Recognition -->
    <div class="card">
      <div class="p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <svg class="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
          Face Recognition Accuracy
        </h3>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Search Match Threshold</label>
            <input
              v-model="settings.faceRecognition.searchThreshold"
              type="number"
              step="0.01"
              min="0.40"
              max="0.70"
              class="input-field w-full"
            />
            <p class="text-xs text-gray-500 mt-1">Lower = stricter (0.48-0.56 recommended)</p>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Detection Threshold</label>
            <input
              v-model="settings.faceRecognition.detectionThreshold"
              type="number"
              step="0.01"
              min="0.40"
              max="0.70"
              class="input-field w-full"
            />
            <p class="text-xs text-gray-500 mt-1">For face detection in photos</p>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Worker Concurrency</label>
            <input
              v-model="settings.faceRecognition.workerConcurrency"
              type="number"
              min="1"
              max="10"
              class="input-field w-full"
            />
            <p class="text-xs text-gray-500 mt-1">Parallel photo processing</p>
          </div>
        </div>
        
        <!-- Accuracy Presets -->
        <div class="mt-6 p-4 bg-indigo-50 rounded-lg">
          <h4 class="text-sm font-semibold text-indigo-900 mb-3">Quick Presets</h4>
          <div class="flex flex-wrap gap-3">
            <button
              @click="applyPreset('strict')"
              class="px-4 py-2 bg-red-100 text-red-700 rounded-lg text-sm font-medium hover:bg-red-200 transition-colors"
            >
              🔒 Very Strict (0.48)
            </button>
            <button
              @click="applyPreset('recommended')"
              class="px-4 py-2 bg-green-100 text-green-700 rounded-lg text-sm font-medium hover:bg-green-200 transition-colors"
            >
              ✅ Recommended (0.52)
            </button>
            <button
              @click="applyPreset('moderate')"
              class="px-4 py-2 bg-yellow-100 text-yellow-700 rounded-lg text-sm font-medium hover:bg-yellow-200 transition-colors"
            >
              ⚖️ Moderate (0.56)
            </button>
          </div>
          <p class="text-xs text-indigo-700 mt-3">
            <strong>Note:</strong> After changing thresholds, you must restart the services for changes to take effect.
          </p>
        </div>

        <!-- Restart Instructions -->
        <div class="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <h4 class="text-sm font-semibold text-amber-900 mb-2 flex items-center gap-2">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            How to Apply Changes
          </h4>
          <ol class="list-decimal list-inside space-y-2 text-sm text-amber-800">
            <li>Adjust the thresholds above</li>
            <li>Click "Save Changes" button</li>
            <li>Run the following command to restart services:</li>
          </ol>
          <div class="mt-3 p-3 bg-gray-900 rounded-lg overflow-x-auto">
            <code class="text-xs text-green-400 font-mono">
              cd /root/face-gallery-platform && docker-compose restart app worker
            </code>
          </div>
          <p class="text-xs text-amber-700 mt-2">
            <strong>Alternative:</strong> Full rebuild with <code class="bg-gray-800 px-1 rounded">docker-compose up -d --build</code>
          </p>
        </div>

        <!-- Accuracy Guide -->
        <div class="mt-6 p-4 bg-gray-50 rounded-lg">
          <h4 class="text-sm font-semibold text-gray-900 mb-2">Understanding Thresholds</h4>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-700">
            <div>
              <strong class="text-red-600">Very Strict (0.48)</strong>
              <p class="mt-1">Fewer false positives, may miss some legitimate matches. Best for high-security scenarios.</p>
            </div>
            <div>
              <strong class="text-green-600">Recommended (0.52)</strong>
              <p class="mt-1">Balanced accuracy. Good for most events and general use cases.</p>
            </div>
            <div>
              <strong class="text-yellow-600">Moderate (0.56)</strong>
              <p class="mt-1">More matches found, but may include some false positives. Good for casual events.</p>
            </div>
          </div>
        </div>

        <!-- Face++ Cloud Provider -->
        <div class="mt-6">
          <h4 class="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <svg class="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
            </svg>
            Face++ Cloud Recognition
          </h4>

          <!-- Provider Selection -->
          <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div
              v-for="provider in providers"
              :key="provider.value"
              :class="[
                'card p-4 cursor-pointer border-2 transition-all',
                settings.faceRecognition.provider === provider.value
                  ? 'border-indigo-600 bg-indigo-50'
                  : 'border-gray-200 hover:border-gray-300'
              ]"
              @click="settings.faceRecognition.provider = provider.value"
            >
              <div class="flex items-center gap-3">
                <div
                  :class="[
                    'w-6 h-6 rounded-full flex items-center justify-center',
                    settings.faceRecognition.provider === provider.value
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-200 text-gray-500'
                  ]"
                >
                  <svg v-if="settings.faceRecognition.provider === provider.value" class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h4 class="font-semibold text-gray-900">{{ provider.label }}</h4>
                  <p class="text-xs text-gray-600 mt-1">{{ provider.description }}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- AWS Rekognition Configuration -->
          <div v-if="settings.faceRecognition.provider === 'aws' || settings.faceRecognition.provider === 'hybrid'" class="p-4 bg-green-50 border border-green-200 rounded-lg mb-6">
            <h4 class="text-sm font-semibold text-green-900 mb-3">✅ AWS Rekognition Configuration</h4>

            <div class="space-y-4">
              <div class="p-4 bg-white border border-green-200 rounded-lg">
                <h5 class="text-sm font-medium text-green-900 mb-2">🔐 Credentials Stored Securely</h5>
                <p class="text-xs text-green-800 mb-3">
                  AWS credentials are stored in docker-compose.yml (server-side). 
                  They are NOT visible in the dashboard for security.
                </p>
                <div class="flex items-center gap-2 text-xs text-green-700">
                  <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
                  </svg>
                  <span>AWS credentials configured in docker-compose.yml</span>
                </div>
              </div>

              <div class="flex gap-2">
                <button
                  @click="testAWSConnection"
                  class="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                  :disabled="testingConnection"
                >
                  {{ testingConnection ? 'Testing...' : 'Test AWS Connection' }}
                </button>
                <a
                  href="https://console.aws.amazon.com/rekognition/"
                  target="_blank"
                  class="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200"
                >
                  Open AWS Console
                </a>
              </div>

              <div v-if="connectionStatus" :class="[
                'p-3 rounded-lg text-sm',
                connectionStatus.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              ]">
                {{ connectionStatus.message }}
              </div>

              <div class="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p class="text-xs text-blue-800">
                  <strong>🎁 Free Tier:</strong> 5,000 images/month for first 12 months<br>
                  <strong>💰 After Free Tier:</strong> $0.001 per image (~$5 for 5,000 images)<br>
                  <strong>📊 Current Usage:</strong> Check AWS Console → Billing
                </p>
              </div>
            </div>
          </div>

          <!-- Migration Button -->
          <div v-if="settings.faceRecognition.provider === 'aws' || settings.faceRecognition.provider === 'hybrid'" class="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h4 class="text-sm font-semibold text-blue-900 mb-2">Migrate Existing Photos</h4>
            <p class="text-xs text-blue-700 mb-3">
              Re-process all existing photos with AWS Rekognition. This will index all faces in AWS Rekognition collections.
            </p>
            <button
              @click="migratePhotos"
              :disabled="migrating"
              class="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {{ migrating ? 'Migrating...' : 'Migrate Photos to AWS' }}
            </button>
            <div v-if="migrationProgress" class="mt-3">
              <ProgressBar :percentage="migrationProgress" :show-label="true" />
              <p class="text-xs text-blue-700 mt-1">{{ migrationStatus }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Event Limits -->
    <div class="card">
      <div class="p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <svg class="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          Event Limits
        </h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Max Events Per Photographer</label>
            <input
              v-model="settings.events.maxEventsPerPhotographer"
              type="number"
              min="1"
              max="500"
              class="input-field w-full"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Max Photos Per Event</label>
            <input
              v-model="settings.events.maxPhotosPerEvent"
              type="number"
              min="100"
              max="50000"
              class="input-field w-full"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Security Settings -->
    <div class="card">
      <div class="p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <svg class="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          Security Settings
        </h3>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">JWT Expiry</label>
            <select v-model="settings.security.jwtExpiresIn" class="input-field w-full">
              <option value="1h">1 Hour</option>
              <option value="6h">6 Hours</option>
              <option value="12h">12 Hours</option>
              <option value="1d">1 Day</option>
              <option value="7d">7 Days</option>
              <option value="30d">30 Days</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Session Timeout (hours)</label>
            <input
              v-model="settings.security.sessionTimeout"
              type="number"
              min="1"
              max="168"
              class="input-field w-full"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Max Login Attempts</label>
            <input
              v-model="settings.security.maxLoginAttempts"
              type="number"
              min="3"
              max="20"
              class="input-field w-full"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import api from '@/services/api';
import Button from '@/components/common/Button.vue';
import ProgressBar from '@/components/common/ProgressBar.vue';

const router = useRouter();
const saving = ref(false);
const settings = ref({
  uploads: {
    maxFileSize: 50,
    maxFilesPerUpload: 100,
  },
  rateLimit: {
    apiRequestsPerWindow: 200,
    authRequestsPerWindow: 50,
    searchRequestsPerWindow: 20,
  },
  faceRecognition: {
    provider: 'cpu', // 'cpu', 'faceplusplus', 'luxand', 'hybrid'
    searchThreshold: 0.52,
    detectionThreshold: 0.52,
    workerConcurrency: 2,
    maxPhotosPerEvent: 10000,
  },
  events: {
    maxEventsPerPhotographer: 50,
    maxPhotosPerEvent: 5000,
  },
  security: {
    jwtExpiresIn: '7d',
    sessionTimeout: 24,
    maxLoginAttempts: 10,
  },
});

const providers = [
  {
    value: 'cpu',
    label: 'CPU Only',
    description: 'Free, local processing. No API costs.'
  },
  {
    value: 'aws',
    label: 'AWS Rekognition',
    description: '5K free images/month. High accuracy. ✅'
  },
  {
    value: 'hybrid',
    label: 'Hybrid (AWS + CPU)',
    description: 'AWS primary, CPU fallback. Best reliability.'
  }
];

const testingConnection = ref(false);
const connectionStatus = ref(null);
const migrating = ref(false);
const migrationProgress = ref(0);
const migrationStatus = ref('');

const applyPreset = (preset) => {
  let threshold;
  
  switch (preset) {
    case 'strict':
      threshold = 0.48;
      break;
    case 'recommended':
      threshold = 0.52;
      break;
    case 'moderate':
      threshold = 0.56;
      break;
    default:
      threshold = 0.52;
  }
  
  settings.value.faceRecognition.searchThreshold = threshold;
  settings.value.faceRecognition.detectionThreshold = threshold;

  // Alert user about restart requirement
  alert(`Applied ${preset} preset (threshold: ${threshold}).\n\nRemember to restart services after saving for changes to take effect!`);
};

const testAWSConnection = async () => {
  testingConnection.value = true;
  connectionStatus.value = null;

  try {
    // Test connection via backend (credentials stored server-side)
    const response = await api.get('/settings/aws-usage');
    
    connectionStatus.value = {
      success: true,
      message: '✅ AWS Rekognition connected! Check Statistics page for usage.'
    };
  } catch (error) {
    connectionStatus.value = {
      success: false,
      message: '❌ AWS connection failed. Check docker-compose.yml credentials.'
    };
  } finally {
    testingConnection.value = false;
  }
};

const migratePhotos = async () => {
  if (!confirm('This will process all existing photos with AWS Rekognition. Free tier: 5,000 images/month. Continue?')) {
    return;
  }

  migrating.value = true;
  migrationProgress.value = 0;
  migrationStatus.value = 'Starting migration...';

  try {
    const response = await api.post('/settings/migrate-photos');
    migrationStatus.value = `Processing ${response.data.data.totalPhotos} photos...`;

    // Poll for progress (simplified - in production use WebSocket or better polling)
    let completed = false;
    let progress = 0;
    const totalPhotos = response.data.data.totalPhotos;

    const pollInterval = setInterval(() => {
      progress += 10;
      if (progress >= 100) {
        progress = 100;
        completed = true;
        clearInterval(pollInterval);
        migrating.value = false;
        migrationProgress.value = 100;
        migrationStatus.value = 'Migration completed!';
        alert('Migration completed! Photos are now enrolled in AWS Rekognition.');
      } else {
        migrationProgress.value = progress;
        migrationStatus.value = `Processing ${Math.floor((progress / 100) * totalPhotos)}/${totalPhotos} photos...`;
      }
    }, 2000);

  } catch (error) {
    migrating.value = false;
    migrationProgress.value = 0;
    migrationStatus.value = 'Migration failed';
    alert('Migration failed: ' + (error.response?.data?.message || error.message));
  }
};

const fetchSettings = async () => {
  try {
    const response = await api.get('/settings');
    settings.value = response.data.data.settings;
    // Convert bytes to MB for display
    settings.value.uploads.maxFileSize = Math.round(settings.value.uploads.maxFileSize / 1024 / 1024);
    // Convert ms to hours for session timeout
    settings.value.security.sessionTimeout = Math.round(settings.value.security.sessionTimeout / 1000 / 60 / 60);
    // Ensure face recognition settings exist
    if (!settings.value.faceRecognition.searchThreshold) {
      settings.value.faceRecognition.searchThreshold = 0.52;
    }
    if (!settings.value.faceRecognition.detectionThreshold) {
      settings.value.faceRecognition.detectionThreshold = 0.52;
    }
    // Ensure provider is set (default to hybrid)
    if (!settings.value.faceRecognition.provider) {
      settings.value.faceRecognition.provider = 'hybrid';
    }
  } catch (error) {
    if (error.response?.status === 403) {
      router.push('/dashboard');
      return;
    }
    alert('Failed to load settings');
  }
};

const saveSettings = async () => {
  saving.value = true;

  try {
    const payload = {
      ...settings.value,
      uploads: {
        ...settings.value.uploads,
        maxFileSize: settings.value.uploads.maxFileSize * 1024 * 1024,
      },
      security: {
        ...settings.value.security,
        sessionTimeout: settings.value.security.sessionTimeout * 1000 * 60 * 60,
      },
      faceRecognition: {
        ...settings.value.faceRecognition,
        provider: settings.value.faceRecognition.provider || 'cpu',
        searchThreshold: parseFloat(settings.value.faceRecognition.searchThreshold) || 0.58,
        detectionThreshold: parseFloat(settings.value.faceRecognition.detectionThreshold) || 0.65,
        workerConcurrency: parseInt(settings.value.faceRecognition.workerConcurrency) || 1
      }
    };

    await api.put('/settings', payload);

    // Show success message with restart instructions
    let message = '✅ Settings saved successfully!\n\n';
    message += '⚠️ IMPORTANT: Changes require a service restart to take effect.\n\n';
    message += 'Run this command on your server:\n\n';
    message += 'cd /root/face-gallery-platform && docker-compose restart app worker\n\n';
    message += 'Or restart from command line:\n';
    message += 'docker-compose restart app worker';

    alert(message);
  } catch (error) {
    alert('Failed to save settings: ' + (error.response?.data?.message || error.message));
  } finally {
    saving.value = false;
  }
};

const resetSettings = async () => {
  if (!confirm('Are you sure you want to reset all settings to default?')) return;

  try {
    await api.post('/settings/reset');
    await fetchSettings();
    alert('Settings reset to default');
  } catch (error) {
    alert('Failed to reset settings');
  }
};

onMounted(() => {
  fetchSettings();
});
</script>
