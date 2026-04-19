<template>
  <div :class="['flex items-center justify-center', sizeClass]">
    <svg
      class="animate-spin"
      :class="colorClass"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        class="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        stroke-width="4"
      />
      <path
        class="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
    <span v-if="text" :class="['ml-3', textClass]">{{ text }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  size: {
    type: String,
    default: 'md',
    validator: (v) => ['sm', 'md', 'lg'].includes(v),
  },
  color: {
    type: String,
    default: 'primary',
    validator: (v) => ['primary', 'white', 'gray'].includes(v),
  },
  text: {
    type: String,
    default: '',
  },
});

const sizeClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'h-5 w-5';
    case 'lg':
      return 'h-12 w-12';
    default:
      return 'h-8 w-8';
  }
});

const colorClass = computed(() => {
  switch (props.color) {
    case 'white':
      return 'text-white';
    case 'gray':
      return 'text-gray-400';
    default:
      return 'text-primary';
  }
});

const textClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'text-sm text-gray-600';
    case 'lg':
      return 'text-lg text-gray-700';
    default:
      return 'text-base text-gray-600';
  }
});
</script>
