<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">Server Statistics</h1>
        <p class="text-gray-600 mt-1">Real-time server monitoring and health status</p>
      </div>
      <Button variant="outline" @click="refreshStats" :loading="loading">
        <svg class="w-5 h-5 mr-2" :class="{ 'animate-spin': loading }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        Refresh
      </Button>
    </div>

    <!-- Error Message -->
    <div v-if="error" class="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
      {{ error }}
    </div>

    <!-- Quick Stats -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div class="card p-4">
        <div class="flex items-center gap-3">
          <div class="p-3 bg-blue-50 rounded-lg">
            <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
            </svg>
          </div>
          <div>
            <p class="text-sm text-gray-600">CPU Usage</p>
            <p class="text-xl font-bold" :class="cpuColor">{{ stats.server?.cpu }}%</p>
          </div>
        </div>
      </div>

      <div class="card p-4">
        <div class="flex items-center gap-3">
          <div class="p-3 bg-purple-50 rounded-lg">
            <svg class="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <div>
            <p class="text-sm text-gray-600">Memory</p>
            <p class="text-xl font-bold" :class="memoryColor">{{ stats.server?.memory.percentage }}%</p>
          </div>
        </div>
      </div>

      <div class="card p-4">
        <div class="flex items-center gap-3">
          <div class="p-3 bg-green-50 rounded-lg">
            <svg class="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
            </svg>
          </div>
          <div>
            <p class="text-sm text-gray-600">Disk</p>
            <p class="text-xl font-bold" :class="diskColor">{{ stats.server?.disk.percentage }}%</p>
          </div>
        </div>
      </div>

      <div class="card p-4">
        <div class="flex items-center gap-3">
          <div class="p-3 bg-indigo-50 rounded-lg">
            <svg class="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <div>
            <p class="text-sm text-gray-600">Photos</p>
            <p class="text-xl font-bold text-gray-900">{{ stats.database?.photos || 0 }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Server Info -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- CPU & Memory -->
      <div class="card">
        <div class="p-6">
          <h3 class="text-lg font-semibold text-gray-900 mb-4">Server Resources</h3>
          <div class="space-y-4">
            <div>
              <div class="flex justify-between text-sm mb-1">
                <span class="text-gray-600">CPU Usage</span>
                <span class="font-medium">{{ stats.server?.cpu }}%</span>
              </div>
              <ProgressBar :percentage="stats.server?.cpu || 0" :color="cpuColor" />
            </div>

            <div>
              <div class="flex justify-between text-sm mb-1">
                <span class="text-gray-600">Memory Usage</span>
                <span class="font-medium">{{ formatBytes(stats.server?.memory?.used) }} / {{ formatBytes(stats.server?.memory?.total) }}</span>
              </div>
              <ProgressBar :percentage="stats.server?.memory?.percentage || 0" :color="memoryColor" />
            </div>

            <div>
              <div class="flex justify-between text-sm mb-1">
                <span class="text-gray-600">Disk Usage</span>
                <span class="font-medium">{{ formatBytes(stats.server?.disk?.used) }} / {{ formatBytes(stats.server?.disk?.total) }}</span>
              </div>
              <ProgressBar :percentage="stats.server?.disk?.percentage || 0" :color="diskColor" />
            </div>
          </div>

          <div class="mt-6 pt-6 border-t border-gray-200">
            <dl class="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt class="text-gray-500">Hostname</dt>
                <dd class="font-medium">{{ stats.server?.hostname }}</dd>
              </div>
              <div>
                <dt class="text-gray-500">Platform</dt>
                <dd class="font-medium">{{ stats.server?.platform }}</dd>
              </div>
              <div>
                <dt class="text-gray-500">Architecture</dt>
                <dd class="font-medium">{{ stats.server?.arch }}</dd>
              </div>
              <div>
                <dt class="text-gray-500">CPU Cores</dt>
                <dd class="font-medium">{{ stats.server?.cpus }}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <!-- API Health -->
      <div class="card">
        <div class="p-6">
          <h3 class="text-lg font-semibold text-gray-900 mb-4">API Health Status</h3>
          <div class="space-y-4">
            <div class="flex items-center justify-between p-3 rounded-lg" :class="stats.api?.database ? 'bg-green-50' : 'bg-red-50'">
              <div class="flex items-center gap-3">
                <div class="w-3 h-3 rounded-full" :class="stats.api?.database ? 'bg-green-500' : 'bg-red-500'"></div>
                <span class="font-medium">Database (MySQL)</span>
              </div>
              <span class="text-sm" :class="stats.api?.database ? 'text-green-700' : 'text-red-700'">
                {{ stats.api?.database ? 'Healthy' : 'Unhealthy' }}
              </span>
            </div>

            <div class="flex items-center justify-between p-3 rounded-lg" :class="stats.api?.redis ? 'bg-green-50' : 'bg-red-50'">
              <div class="flex items-center gap-3">
                <div class="w-3 h-3 rounded-full" :class="stats.api?.redis ? 'bg-green-500' : 'bg-red-500'"></div>
                <span class="font-medium">Redis Queue</span>
              </div>
              <span class="text-sm" :class="stats.api?.redis ? 'text-green-700' : 'text-red-700'">
                {{ stats.api?.redis ? 'Healthy' : 'Unhealthy' }}
              </span>
            </div>

            <div class="p-3 bg-gray-50 rounded-lg">
              <div class="flex justify-between mb-2">
                <span class="text-gray-600">Response Time</span>
                <span class="font-medium">{{ stats.api?.responseTime }}ms</span>
              </div>
              <div class="flex justify-between mb-2">
                <span class="text-gray-600">Uptime</span>
                <span class="font-medium">{{ formatUptime(stats.api?.uptime) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">Last Check</span>
                <span class="font-medium">{{ formatTime(stats.api?.timestamp) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Database Stats -->
    <div class="card">
      <div class="p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Database Statistics</h3>
        <div class="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div class="text-center p-4 bg-gray-50 rounded-lg">
            <p class="text-2xl font-bold text-gray-900">{{ stats.database?.users || 0 }}</p>
            <p class="text-sm text-gray-600 mt-1">Users</p>
          </div>
          <div class="text-center p-4 bg-gray-50 rounded-lg">
            <p class="text-2xl font-bold text-gray-900">{{ stats.database?.events || 0 }}</p>
            <p class="text-sm text-gray-600 mt-1">Events</p>
          </div>
          <div class="text-center p-4 bg-gray-50 rounded-lg">
            <p class="text-2xl font-bold text-gray-900">{{ stats.database?.photos || 0 }}</p>
            <p class="text-sm text-gray-600 mt-1">Total Photos</p>
          </div>
          <div class="text-center p-4 bg-green-50 rounded-lg">
            <p class="text-2xl font-bold text-green-700">{{ stats.database?.processedPhotos || 0 }}</p>
            <p class="text-sm text-green-600 mt-1">Processed</p>
          </div>
          <div class="text-center p-4 bg-yellow-50 rounded-lg">
            <p class="text-2xl font-bold text-yellow-700">{{ stats.database?.pendingPhotos || 0 }}</p>
            <p class="text-sm text-yellow-600 mt-1">Pending</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Network Stats -->
    <div class="card">
      <div class="p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Network Traffic</h3>
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div class="p-4 bg-blue-50 rounded-lg">
            <div class="flex items-center gap-2 mb-2">
              <svg class="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
              <span class="text-sm text-blue-700">Download/sec</span>
            </div>
            <p class="text-xl font-bold text-blue-900">{{ formatBytes(stats.server?.network?.rxPerSec || 0) }}/s</p>
          </div>
          <div class="p-4 bg-purple-50 rounded-lg">
            <div class="flex items-center gap-2 mb-2">
              <svg class="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
              <span class="text-sm text-purple-700">Upload/sec</span>
            </div>
            <p class="text-xl font-bold text-purple-900">{{ formatBytes(stats.server?.network?.txPerSec || 0) }}/s</p>
          </div>
          <div class="p-4 bg-green-50 rounded-lg">
            <div class="flex items-center gap-2 mb-2">
              <svg class="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
              <span class="text-sm text-green-700">Total Download</span>
            </div>
            <p class="text-xl font-bold text-green-900">{{ formatBytes(stats.server?.network?.totalRx || 0) }}</p>
          </div>
          <div class="p-4 bg-orange-50 rounded-lg">
            <div class="flex items-center gap-2 mb-2">
              <svg class="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
              <span class="text-sm text-orange-700">Total Upload</span>
            </div>
            <p class="text-xl font-bold text-orange-900">{{ formatBytes(stats.server?.network?.totalTx || 0) }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Process Info -->
    <div class="card">
      <div class="p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Node.js Process</h3>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span class="text-gray-500">PID</span>
            <p class="font-medium">{{ stats.process?.pid }}</p>
          </div>
          <div>
            <span class="text-gray-500">Node Version</span>
            <p class="font-medium">{{ stats.process?.nodeVersion }}</p>
          </div>
          <div>
            <span class="text-gray-500">Process Uptime</span>
            <p class="font-medium">{{ formatUptime(stats.process?.uptime) }}</p>
          </div>
          <div>
            <span class="text-gray-500">Heap Used</span>
            <p class="font-medium">{{ formatBytes(stats.process?.memoryUsage?.heapUsed) }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- API Usage Statistics -->
    <div class="card">
      <div class="p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <svg class="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          Face Recognition API Usage
        </h3>

        <!-- AWS Rekognition Free Tier Progress -->
        <div class="mb-6 p-4 bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-lg">
          <div class="flex items-center justify-between mb-2">
            <h4 class="text-sm font-semibold text-orange-900">🎁 AWS Rekognition Free Tier</h4>
            <span class="text-xs font-medium text-orange-700">Resets monthly</span>
          </div>
          <div class="mb-2">
            <div class="flex justify-between text-xs mb-1">
              <span class="text-orange-800">Used: <strong>{{ awsUsage.freeTierUsed || 0 }}</strong> / 5,000 images</span>
              <span class="text-orange-800">Remaining: <strong>{{ awsUsage.freeTierRemaining || 5000 }}</strong></span>
            </div>
            <div class="w-full bg-orange-200 rounded-full h-3">
              <div 
                class="bg-gradient-to-r from-orange-500 to-amber-500 h-3 rounded-full transition-all duration-500"
                :style="{ width: Math.min((awsUsage.freeTierUsed || 0) / 50, 100) + '%' }"
              ></div>
            </div>
          </div>
          <p class="text-xs text-orange-800">
            <strong>💰 Cost:</strong> $0.00 (Free tier includes 5,000 images/month for first 12 months)
          </p>
        </div>

        <!-- API Usage Stats -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div class="p-4 bg-orange-50 rounded-lg">
            <p class="text-sm text-orange-700 font-medium">Today's Calls</p>
            <p class="text-2xl font-bold text-orange-900">{{ awsUsage.today || 0 }}</p>
          </div>
          <div class="p-4 bg-green-50 rounded-lg">
            <p class="text-sm text-green-700 font-medium">Remaining (Today)</p>
            <p class="text-2xl font-bold text-green-900">{{ awsUsage.remaining || 500 }}</p>
          </div>
          <div class="p-4 bg-blue-50 rounded-lg">
            <p class="text-sm text-blue-700 font-medium">Success Rate</p>
            <p class="text-2xl font-bold text-blue-900">{{ awsUsage.successRate || '0' }}%</p>
          </div>
          <div class="p-4 bg-purple-50 rounded-lg">
            <p class="text-sm text-purple-700 font-medium">Total (30d)</p>
            <p class="text-2xl font-bold text-purple-900">{{ awsUsage.total || 0 }}</p>
          </div>
        </div>

        <!-- Provider Breakdown -->
        <div class="mb-6">
          <h4 class="text-sm font-semibold text-gray-900 mb-3">Processing by Provider</h4>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div class="flex items-center justify-between mb-2">
                <span class="text-sm font-medium text-blue-900">CPU Only</span>
                <svg class="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13 7H7v6h6V7z"/>
                  <path fill-rule="evenodd" d="M7 2a1 1 0 012 0v1h2V2a1 1 0 112 0v1h2a2 2 0 012 2v2H3V5a2 2 0 012-2h2V2zM3 13v-2h14v2a2 2 0 01-2 2h-2v2a1 1 0 11-2 0v-2H9v2a1 1 0 11-2 0v-2H5a2 2 0 01-2-2z" clip-rule="evenodd"/>
                </svg>
              </div>
              <p class="text-2xl font-bold text-blue-900">{{ providerBreakdown.cpu || 0 }}</p>
              <p class="text-xs text-blue-700 mt-1">photos processed</p>
            </div>
            <div class="p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <div class="flex items-center justify-between mb-2">
                <span class="text-sm font-medium text-orange-900">AWS Rekognition</span>
                <svg class="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 0l-2 2a1 1 0 101.414 1.414L8 10.414l1.293 1.293a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
                </svg>
              </div>
              <p class="text-2xl font-bold text-orange-900">{{ providerBreakdown.aws || 0 }}</p>
              <p class="text-xs text-orange-700 mt-1">photos processed</p>
            </div>
            <div class="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div class="flex items-center justify-between mb-2">
                <span class="text-sm font-medium text-green-900">Hybrid</span>
                <svg class="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M4 2a2 2 0 00-2 2v11a3 3 0 106 0V4a2 2 0 00-2-2H4zm1 14a1 1 0 100-2 1 1 0 000 2zm5-1.757l4.9-4.9a2 2 0 000-2.828L13.485 5.1a2 2 0 00-2.828 0L10 5.757v8.486zM16 18H9.071l6-6H16a2 2 0 012 2v2a2 2 0 01-2 2z" clip-rule="evenodd"/>
                </svg>
              </div>
              <p class="text-2xl font-bold text-green-900">{{ providerBreakdown.hybrid || 0 }}</p>
              <p class="text-xs text-green-700 mt-1">photos processed</p>
            </div>
          </div>
        </div>

        <div class="flex gap-3">
          <Button variant="outline" size="sm" @click="loadApiUsage" :loading="loadingApiUsage">
            Refresh Usage
          </Button>
          <Button variant="outline" size="sm" @click="router.push('/dashboard/settings')">
            Configure AWS
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import api from '@/services/api';
import ProgressBar from '@/components/common/ProgressBar.vue';

const router = useRouter();
const authStore = useAuthStore();
const loading = ref(false);
const error = ref(null);
const stats = ref({});
const awsUsage = ref({});
const providerBreakdown = ref({});
const loadingApiUsage = ref(false);

const cpuColor = computed(() => {
  const cpu = stats.value.server?.cpu || 0;
  if (cpu > 80) return 'text-red-600';
  if (cpu > 60) return 'text-yellow-600';
  return 'text-green-600';
});

const memoryColor = computed(() => {
  const mem = stats.value.server?.memory?.percentage || 0;
  if (mem > 80) return 'text-red-600';
  if (mem > 60) return 'text-yellow-600';
  return 'text-green-600';
});

const diskColor = computed(() => {
  const disk = stats.value.server?.disk?.percentage || 0;
  if (disk > 80) return 'text-red-600';
  if (disk > 60) return 'text-yellow-600';
  return 'text-green-600';
});

const fetchStats = async () => {
  // Check admin status before fetching
  if (!authStore.user || !authStore.isAdmin) {
    router.push('/dashboard');
    return;
  }

  loading.value = true;
  error.value = null;
  try {
    const response = await api.get('/statistics');
    stats.value = response.data.data;
  } catch (err) {
    if (err.response?.status === 403) {
      // User doesn't have permission, redirect to dashboard
      router.push('/dashboard');
      return;
    }
    if (err.response?.status === 401) {
      // Not authenticated, redirect to login
      router.push('/login');
      return;
    }
    error.value = 'Failed to load statistics. Please try again.';
    console.error('Failed to load statistics:', err);
  } finally {
    loading.value = false;
  }
};

const refreshStats = () => {
  fetchStats();
};

const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const formatUptime = (seconds) => {
  if (!seconds) return '0s';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

const formatTime = (timestamp) => {
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleTimeString();
};

const loadApiUsage = async () => {
  loadingApiUsage.value = true;
  try {
    const [usageResponse, photoResponse] = await Promise.all([
      api.get('/statistics/api-usage'),
      api.get('/photos/status')
    ]);

    const stats = usageResponse.data.data.stats;
    
    // AWS usage
    awsUsage.value = {
      today: stats.aws?.today || 0,
      remaining: stats.aws?.remaining || 500,
      successRate: stats.successRate || '0',
      total: stats.aws?.total || 0,
      freeTierUsed: stats.aws?.freeTier?.used || 0,
      freeTierRemaining: stats.aws?.freeTier?.remaining || 5000
    };
    
    // Provider breakdown from photos
    const photoStats = photoResponse.data.data;
    providerBreakdown.value = {
      cpu: photoStats.serviceBreakdown?.cpu || 0,
      aws: photoStats.serviceBreakdown?.aws || 0,
      hybrid: photoStats.serviceBreakdown?.hybrid || 0
    };
  } catch (error) {
    console.error('Failed to load API usage:', error);
  } finally {
    loadingApiUsage.value = false;
  }
};

onMounted(() => {
  fetchStats();
  loadApiUsage();
  // Auto-refresh every 30 seconds
  setInterval(fetchStats, 30000);
  // Refresh API usage every 5 minutes
  setInterval(loadApiUsage, 300000);
});
</script>
