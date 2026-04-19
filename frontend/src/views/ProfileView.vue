<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">My Profile</h1>
        <p class="text-gray-600 mt-1">Manage your account settings</p>
      </div>
    </div>

    <!-- Profile Card -->
    <div class="card overflow-hidden">
      <div class="p-6">
        <div class="flex items-center gap-6 mb-6">
          <div class="w-24 h-24 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-3xl font-bold">
            {{ authStore.userEmail?.charAt(0).toUpperCase() }}
          </div>
          <div>
            <h2 class="text-xl font-semibold text-gray-900">{{ authStore.userEmail }}</h2>
            <span
              :class="[
                'inline-block mt-2 px-3 py-1 rounded-full text-sm font-medium',
                authStore.userRole === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700',
              ]"
            >
              {{ authStore.userRole }}
            </span>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <div class="flex items-center gap-2">
              <input
                v-model="emailForm.email"
                type="email"
                class="input-field flex-1"
                :disabled="saving"
              />
              <Button
                v-if="emailForm.email !== authStore.userEmail"
                variant="outline"
                :loading="saving"
                @click="updateEmail"
              >
                Update
              </Button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Account Created</label>
            <div class="px-4 py-2.5 bg-gray-50 rounded-lg text-gray-700">
              {{ formatDate(authStore.user?.createdAt) || 'N/A' }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Change Password Section -->
    <div class="card">
      <div class="p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Change Password</h3>
        <form @submit.prevent="handleChangePassword" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">New Password</label>
            <div class="relative">
              <input
                v-model="passwordForm.newPassword"
                :type="showNewPassword ? 'text' : 'password'"
                placeholder="Min. 6 characters"
                minlength="6"
                class="input-field w-full pr-10"
                :disabled="saving"
                required
              />
              <button
                type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 touch-target"
                @click="showNewPassword = !showNewPassword"
                tabindex="-1"
              >
                <svg v-if="showNewPassword" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                </svg>
                <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
            <div class="relative">
              <input
                v-model="passwordForm.confirmPassword"
                :type="showConfirmPassword ? 'text' : 'password'"
                placeholder="Re-enter new password"
                class="input-field w-full pr-10"
                :disabled="saving"
                required
              />
              <button
                type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 touch-target"
                @click="showConfirmPassword = !showConfirmPassword"
                tabindex="-1"
              >
                <svg v-if="showConfirmPassword" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                </svg>
                <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </button>
            </div>
          </div>

          <div class="flex items-center gap-3 pt-4">
            <Button type="submit" :loading="saving">
              <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
              Change Password
            </Button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useAuthStore } from '@/stores/auth.store';
import { useUserStore } from '@/stores/user.store';
import Button from '@/components/common/Button.vue';

const authStore = useAuthStore();
const userStore = useUserStore();

const saving = ref(false);
const showNewPassword = ref(false);
const showConfirmPassword = ref(false);

const emailForm = ref({
  email: '',
});

const passwordForm = ref({
  newPassword: '',
  confirmPassword: '',
});

const formatDate = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

const updateEmail = async () => {
  if (!authStore.user?.id) return;

  saving.value = true;
  try {
    const updatedUser = await userStore.updateCurrentUser({
      email: emailForm.value.email,
    });
    authStore.setUser({
      ...authStore.user,
      email: updatedUser.email,
    });
    alert('Email updated successfully');
  } catch (error) {
    alert(error.response?.data?.error || error.message || 'Failed to update email');
  } finally {
    saving.value = false;
  }
};

const handleChangePassword = async () => {
  if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
    alert('New passwords do not match');
    return;
  }

  if (passwordForm.value.newPassword.length < 6) {
    alert('Password must be at least 6 characters long');
    return;
  }

  saving.value = true;

  try {
    // Change password using the self-service endpoint
    await userStore.changeCurrentUserPassword(passwordForm.value.newPassword);

    // Clear form
    passwordForm.value = {
      newPassword: '',
      confirmPassword: '',
    };

    alert('Password changed successfully. Please login again with your new password.');
    authStore.logout();
    window.location.href = '/login';
  } catch (error) {
    alert(error.response?.data?.error || error.message || 'Failed to change password');
  } finally {
    saving.value = false;
  }
};

onMounted(() => {
  if (authStore.user) {
    emailForm.value.email = authStore.userEmail;
  }
});
</script>
