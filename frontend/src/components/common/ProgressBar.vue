<template>
  <div :class="['w-full', className]">
    <div v-if="showLabel && (label || percentage !== null)" class="flex justify-between mb-1">
      <span v-if="label" class="text-sm font-medium text-gray-700">{{ label }}</span>
      <span v-if="percentage !== null" class="text-sm font-medium text-gray-700">{{ percentage }}%</span>
    </div>
    <div class="progress-bar">
      <div
        class="progress-bar-fill"
        :style="{ width: `${percentage}%` }"
        :class="animated ? 'animate-pulse' : ''"
      />
    </div>
    <p v-if="showStatus && status" class="mt-1 text-sm text-gray-500">{{ status }}</p>
  </div>
</template>

<script setup>
defineProps({
  percentage: {
    type: Number,
    default: 0,
  },
  label: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    default: '',
  },
  showLabel: {
    type: Boolean,
    default: true,
  },
  showStatus: {
    type: Boolean,
    default: false,
  },
  animated: {
    type: Boolean,
    default: true,
  },
  className: {
    type: String,
    default: '',
  },
});
</script>
