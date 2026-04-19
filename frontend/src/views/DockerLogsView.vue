<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">Docker Logs Monitor</h1>
        <p class="text-gray-600 mt-1">Real-time container logs and processing data</p>
      </div>
      <div class="flex gap-3">
        <Button variant="outline" @click="clearLogs" :disabled="!isStreaming">
          <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Clear Logs
        </Button>
        <Button :variant="isStreaming ? 'outline' : 'default'" @click="toggleStreaming">
          <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {{ isStreaming ? 'Stop Live' : 'Start Live' }}
        </Button>
      </div>
    </div>

    <!-- Container Selection -->
    <div class="card">
      <div class="p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Select Container</h3>
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <button
            v-for="container in containers"
            :key="container.name"
            :class="[
              'p-4 rounded-lg border-2 transition-all text-center',
              selectedContainer === container.name
                ? 'border-indigo-600 bg-indigo-50'
                : 'border-gray-200 hover:border-gray-300'
            ]"
            @click="selectContainer(container.name)"
          >
            <div :class="['w-3 h-3 rounded-full mx-auto mb-2', container.status === 'running' ? 'bg-green-500' : 'bg-gray-400']"></div>
            <p class="text-sm font-medium text-gray-900">{{ container.displayName }}</p>
            <p class="text-xs text-gray-500 mt-1">{{ container.name }}</p>
          </button>
        </div>
      </div>
    </div>

    <!-- Log Controls -->
    <div class="card">
      <div class="p-6">
        <div class="flex flex-wrap gap-4">
          <div class="flex-1 min-w-[200px]">
            <label class="block text-sm font-medium text-gray-700 mb-1">Log Lines</label>
            <select v-model="logLines" class="input-field w-full">
              <option value="50">Last 50 lines</option>
              <option value="100">Last 100 lines</option>
              <option value="200">Last 200 lines</option>
              <option value="500">Last 500 lines</option>
            </select>
          </div>
          <div class="flex-1 min-w-[200px]">
            <label class="block text-sm font-medium text-gray-700 mb-1">Filter Level</label>
            <select v-model="logFilter" class="input-field w-full">
              <option value="all">All Levels</option>
              <option value="error">Errors Only</option>
              <option value="warn">Warnings + Errors</option>
              <option value="info">Info + Warnings + Errors</option>
            </select>
          </div>
          <div class="flex-1 min-w-[200px]">
            <label class="block text-sm font-medium text-gray-700 mb-1">Search Logs</label>
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Search keywords..."
              class="input-field w-full"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Log Display -->
    <div class="card">
      <div class="p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-semibold text-gray-900">
            {{ selectedContainer ? selectedContainer + ' Logs' : 'Select a container' }}
          </h3>
          <div class="flex items-center gap-2">
            <span v-if="isStreaming" class="flex items-center gap-2 text-sm text-green-700">
              <span class="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              Live Streaming
            </span>
            <span class="text-sm text-gray-500">{{ filteredLogs.length }} lines</span>
          </div>
        </div>

        <!-- Log Content -->
        <div class="bg-gray-900 rounded-lg p-4 font-mono text-sm overflow-x-auto h-[600px] overflow-y-auto" ref="logContainer">
          <div v-if="logs.length === 0" class="text-gray-500 text-center py-20">
            <svg class="w-16 h-16 mx-auto mb-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p>No logs to display</p>
            <p class="text-xs mt-2">Select a container and start streaming</p>
          </div>
          <div v-else>
            <div
              v-for="(log, index) in filteredLogs"
              :key="index"
              :class="[
                'py-1 border-b border-gray-800',
                log.level === 'error' ? 'bg-red-900/20' :
                log.level === 'warn' ? 'bg-yellow-900/20' :
                log.level === 'info' ? 'bg-blue-900/20' : ''
              ]"
            >
              <span class="text-gray-500">{{ log.timestamp }}</span>
              <span :class="[
                'ml-2 px-2 py-0.5 rounded text-xs font-medium',
                log.level === 'error' ? 'bg-red-500 text-white' :
                log.level === 'warn' ? 'bg-yellow-500 text-black' :
                log.level === 'info' ? 'bg-blue-500 text-white' :
                'bg-gray-500 text-white'
              ]">
                {{ log.level.toUpperCase() }}
              </span>
              <span class="ml-2 text-gray-300">{{ log.message }}</span>
            </div>
          </div>
        </div>

        <!-- Auto-scroll Toggle -->
        <div class="mt-4 flex items-center gap-2">
          <input
            type="checkbox"
            id="autoScroll"
            v-model="autoScroll"
            class="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label for="autoScroll" class="text-sm text-gray-700">Auto-scroll to bottom</label>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useAuthStore } from '@/stores/auth.store';
import api from '@/services/api';
import Button from '@/components/common/Button.vue';

const authStore = useAuthStore();

// Container state
const containers = ref([
  { name: 'face-gallery-app', displayName: 'App (Express)', status: 'running' },
  { name: 'face-gallery-worker', displayName: 'Worker (AI)', status: 'running' },
  { name: 'face-gallery-nginx', displayName: 'Nginx', status: 'running' },
  { name: 'face-gallery-mysql', displayName: 'MySQL', status: 'running' },
  { name: 'face-gallery-redis', displayName: 'Redis', status: 'running' },
  { name: 'face-gallery-phpmyadmin', displayName: 'phpMyAdmin', status: 'running' }
]);

const selectedContainer = ref('face-gallery-app');
const isStreaming = ref(false);
const logs = ref([]);
const logLines = ref('100');
const logFilter = ref('all');
const searchQuery = ref('');
const autoScroll = ref(true);
const logContainer = ref(null);
const streamInterval = ref(null);

// Computed logs with filtering
const filteredLogs = computed(() => {
  let filtered = [...logs.value];
  
  // Filter by level
  if (logFilter.value !== 'all') {
    filtered = filtered.filter(log => {
      if (logFilter.value === 'error') return log.level === 'error';
      if (logFilter.value === 'warn') return ['error', 'warn'].includes(log.level);
      if (logFilter.value === 'info') return ['error', 'warn', 'info'].includes(log.level);
      return true;
    });
  }
  
  // Filter by search query
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    filtered = filtered.filter(log => 
      log.message.toLowerCase().includes(query) ||
      log.timestamp.toLowerCase().includes(query)
    );
  }
  
  return filtered;
});

// Select container
const selectContainer = (containerName) => {
  selectedContainer.value = containerName;
  logs.value = [];
  if (isStreaming.value) {
    stopStreaming();
    startStreaming();
  }
};

// Clear logs
const clearLogs = () => {
  logs.value = [];
};

// Toggle streaming
const toggleStreaming = () => {
  if (isStreaming.value) {
    stopStreaming();
  } else {
    startStreaming();
  }
};

// Start streaming logs
const startStreaming = async () => {
  if (!selectedContainer.value) return;
  
  isStreaming.value = true;
  
  // Fetch initial logs
  await fetchLogs();
  
  // Poll for new logs every 2 seconds
  streamInterval.value = setInterval(fetchLogs, 2000);
};

// Stop streaming
const stopStreaming = () => {
  isStreaming.value = false;
  if (streamInterval.value) {
    clearInterval(streamInterval.value);
    streamInterval.value = null;
  }
};

// Fetch logs from backend
const fetchLogs = async () => {
  try {
    const response = await api.get(`/docker/logs/${selectedContainer.value}?lines=${logLines.value}`);
    const newLogs = parseLogs(response.data.data.logs);
    
    // Append new logs (avoid duplicates)
    if (newLogs.length > 0) {
      const lastTimestamp = logs.value.length > 0 ? logs.value[logs.value.length - 1].timestamp : null;
      const uniqueLogs = newLogs.filter(log => log.timestamp !== lastTimestamp);
      logs.value = [...logs.value, ...uniqueLogs].slice(-1000); // Keep last 1000 lines
    }
    
    // Auto-scroll
    if (autoScroll.value && logContainer.value) {
      setTimeout(() => {
        logContainer.value.scrollTop = logContainer.value.scrollHeight;
      }, 100);
    }
  } catch (error) {
    console.error('Failed to fetch logs:', error);
    if (error.response?.status === 403) {
      // Not admin, redirect
      stopStreaming();
    }
  }
};

// Parse log lines into structured format
const parseLogs = (logText) => {
  if (!logText) return [];
  
  const lines = logText.split('\n').filter(line => line.trim());
  
  return lines.map(line => {
    // Try to parse JSON logs (Winston format)
    try {
      const json = JSON.parse(line);
      return {
        timestamp: json.timestamp || new Date().toISOString(),
        level: json.level || 'info',
        message: json.message || line
      };
    } catch (e) {
      // Plain text log (Nginx, Redis, etc.)
      const match = line.match(/^(\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}) \[(\w+)\]/);
      if (match) {
        return {
          timestamp: match[1],
          level: match[2],
          message: line.substring(match[0].length).trim()
        };
      }
      
      // MySQL log format
      const mysqlMatch = line.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+Z) (\d+) \[(\w+)\]/);
      if (mysqlMatch) {
        return {
          timestamp: mysqlMatch[1],
          level: mysqlMatch[3].toLowerCase(),
          message: line.substring(mysqlMatch[0].length).trim()
        };
      }
      
      // Default: treat as info
      return {
        timestamp: new Date().toISOString(),
        level: 'info',
        message: line
      };
    }
  });
};

// Watch for container changes
watch(selectedContainer, () => {
  logs.value = [];
  if (isStreaming.value) {
    fetchLogs();
  }
});

// Cleanup on unmount
onUnmounted(() => {
  stopStreaming();
});

// Initial fetch
onMounted(() => {
  if (!authStore.user || !authStore.isAdmin) {
    // Redirect non-admin users
    return;
  }
  
  // Auto-start streaming for selected container
  startStreaming();
});
</script>
