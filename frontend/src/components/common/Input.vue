<template>
  <div :class="['form-group', className]">
    <label v-if="label" :for="id" class="block text-sm font-medium text-gray-700 mb-1">
      {{ label }}
      <span v-if="required" class="text-red-500">*</span>
    </label>
    <input
      :id="id"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      :required="required"
      :class="[
        'input-field',
        error ? 'border-red-500 focus:ring-red-500' : '',
      ]"
      @input="$emit('update:modelValue', $event.target.value)"
      @blur="$emit('blur', $event)"
    />
    <p v-if="error || hint" :class="['mt-1 text-sm', error ? 'text-red-500' : 'text-gray-500']">
      {{ error || hint }}
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  label: {
    type: String,
    default: '',
  },
  type: {
    type: String,
    default: 'text',
  },
  placeholder: {
    type: String,
    default: '',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  required: {
    type: Boolean,
    default: false,
  },
  error: {
    type: String,
    default: '',
  },
  hint: {
    type: String,
    default: '',
  },
  className: {
    type: String,
    default: '',
  },
});

defineEmits(['update:modelValue', 'blur']);

const id = computed(() => props.label?.toLowerCase().replace(/\s+/g, '-') || `input-${Math.random().toString(36).substr(2, 9)}`);
</script>
