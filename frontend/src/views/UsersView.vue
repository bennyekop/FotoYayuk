<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">User Management</h1>
        <p class="text-gray-600 mt-1">Manage photographers and admin users</p>
      </div>
      <Button @click="openCreateModal">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Add User
      </Button>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="card p-4">
        <div class="flex items-center gap-3">
          <div class="p-3 bg-indigo-50 rounded-lg">
            <svg class="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
          <div>
            <p class="text-sm text-gray-600">Total Users</p>
            <p class="text-2xl font-bold text-gray-900">{{ userStore.pagination.total }}</p>
          </div>
        </div>
      </div>
      <div class="card p-4">
        <div class="flex items-center gap-3">
          <div class="p-3 bg-purple-50 rounded-lg">
            <svg class="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div>
            <p class="text-sm text-gray-600">Admins</p>
            <p class="text-2xl font-bold text-gray-900">{{ userStore.adminUsers.length }}</p>
          </div>
        </div>
      </div>
      <div class="card p-4">
        <div class="flex items-center gap-3">
          <div class="p-3 bg-blue-50 rounded-lg">
            <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            </svg>
          </div>
          <div>
            <p class="text-sm text-gray-600">Photographers</p>
            <p class="text-2xl font-bold text-gray-900">{{ userStore.photographerUsers.length }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Users Table -->
    <div class="card overflow-hidden">
      <div class="p-4 border-b border-gray-200">
        <div class="flex flex-col sm:flex-row gap-4">
          <div class="flex-1">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Search users..."
              class="input-field w-full"
              @input="debouncedSearch"
            />
          </div>
          <div>
            <select
              v-model="roleFilter"
              class="input-field"
              @change="fetchUsers"
            >
              <option value="">All Roles</option>
              <option value="ADMIN">Admin</option>
              <option value="PHOTOGRAPHER">Photographer</option>
            </select>
          </div>
        </div>
      </div>

      <div v-if="userStore.loading" class="flex justify-center py-12">
        <LoadingSpinner size="lg" text="Loading users..." />
      </div>

      <div v-else-if="userStore.users.length === 0" class="text-center py-12">
        <svg class="w-16 h-16 mx-auto text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
        <p class="text-gray-600 mt-4">No users found</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Events</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
              <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr
              v-for="user in userStore.users"
              :key="user.id"
              class="hover:bg-gray-50"
            >
              <td class="px-4 py-4 whitespace-nowrap">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-medium">
                    {{ user.email.charAt(0).toUpperCase() }}
                  </div>
                  <div>
                    <div class="font-medium text-gray-900">{{ user.email }}</div>
                  </div>
                </div>
              </td>
              <td class="px-4 py-4 whitespace-nowrap">
                <span
                  :class="[
                    'px-3 py-1 rounded-full text-xs font-medium',
                    user.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700',
                  ]"
                >
                  {{ user.role }}
                </span>
              </td>
              <td class="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                {{ user._count?.events || 0 }}
              </td>
              <td class="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                {{ formatDate(user.createdAt) }}
              </td>
              <td class="px-4 py-4 whitespace-nowrap text-right">
                <div class="flex items-center justify-end gap-2">
                  <button
                    class="p-2 text-gray-500 hover:text-indigo-600 touch-target"
                    @click="openEditModal(user)"
                    title="Edit user"
                  >
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    class="p-2 text-gray-500 hover:text-indigo-600 touch-target"
                    @click="openPasswordModal(user)"
                    title="Change password"
                  >
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                    </svg>
                  </button>
                  <button
                    v-if="user.role === 'PHOTOGRAPHER' || userStore.adminUsers.length > 1"
                    class="p-2 text-gray-500 hover:text-red-600 touch-target"
                    @click="confirmDelete(user)"
                    title="Delete user"
                  >
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="userStore.pagination.totalPages > 1" class="p-4 border-t border-gray-200 flex items-center justify-between">
        <span class="text-sm text-gray-600">
          Showing {{ (userStore.pagination.page - 1) * userStore.pagination.limit + 1 }} to {{ Math.min(userStore.pagination.page * userStore.pagination.limit, userStore.pagination.total) }} of {{ userStore.pagination.total }} users
        </span>
        <div class="flex gap-2">
          <Button
            variant="outline"
            :disabled="userStore.pagination.page === 1"
            @click="changePage(userStore.pagination.page - 1)"
          >
            Previous
          </Button>
          <Button
            variant="outline"
            :disabled="userStore.pagination.page === userStore.pagination.totalPages"
            @click="changePage(userStore.pagination.page + 1)"
          >
            Next
          </Button>
        </div>
      </div>
    </div>

    <!-- Create/Edit Modal -->
    <Modal
      v-if="showUserModal"
      :title="editingUser ? 'Edit User' : 'Add New User'"
      @close="closeUserModal"
    >
      <form @submit.prevent="handleSubmit" class="space-y-4">
        <Input
          v-model="formData.email"
          label="Email"
          type="email"
          :disabled="!!editingUser"
          placeholder="user@example.com"
          required
        />

        <Input
          v-if="!editingUser"
          v-model="formData.password"
          label="Password"
          type="password"
          placeholder="Min. 6 characters"
          minlength="6"
          required
        />

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Role</label>
          <select
            v-model="formData.role"
            class="input-field w-full"
            required
          >
            <option value="PHOTOGRAPHER">Photographer</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>

        <div class="flex gap-3 pt-4">
          <Button type="button" variant="outline" @click="closeUserModal" class="flex-1">
            Cancel
          </Button>
          <Button type="submit" :loading="submitting" class="flex-1">
            {{ editingUser ? 'Update' : 'Create' }}
          </Button>
        </div>
      </form>
    </Modal>

    <!-- Password Change Modal -->
    <Modal
      v-if="showPasswordModal"
      title="Change Password"
      @close="closePasswordModal"
    >
      <form @submit.prevent="handlePasswordChange" class="space-y-4">
        <p class="text-sm text-gray-600">Changing password for: <span class="font-medium">{{ selectedUser?.email }}</span></p>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">New Password</label>
          <div class="relative">
            <input
              v-model="passwordForm.newPassword"
              :type="showNewPassword ? 'text' : 'password'"
              placeholder="Min. 6 characters"
              minlength="6"
              class="input-field w-full pr-10"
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
          <label class="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
          <div class="relative">
            <input
              v-model="passwordForm.confirmPassword"
              :type="showConfirmPassword ? 'text' : 'password'"
              placeholder="Re-enter password"
              class="input-field w-full pr-10"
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

        <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <p class="text-sm text-yellow-800">
            <strong>Note:</strong> User will need to login again with the new password.
          </p>
        </div>

        <div class="flex gap-3 pt-4">
          <Button type="button" variant="outline" @click="closePasswordModal" class="flex-1">
            Cancel
          </Button>
          <Button type="submit" :loading="submitting" class="flex-1">
            Change Password
          </Button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useUserStore } from '@/stores/user.store';
import Button from '@/components/common/Button.vue';
import Input from '@/components/common/Input.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import Modal from '@/components/common/Modal.vue';

const userStore = useUserStore();

const searchQuery = ref('');
const roleFilter = ref('');
const showUserModal = ref(false);
const showPasswordModal = ref(false);
const showNewPassword = ref(false);
const showConfirmPassword = ref(false);
const editingUser = ref(null);
const selectedUser = ref(null);
const submitting = ref(false);

const formData = ref({
  email: '',
  password: '',
  role: 'PHOTOGRAPHER',
});

const passwordForm = ref({
  newPassword: '',
  confirmPassword: '',
});

let searchTimeout = null;

const debouncedSearch = () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    fetchUsers();
  }, 300);
};

const fetchUsers = () => {
  const params = {
    page: 1,
    limit: 10,
  };

  if (roleFilter.value) {
    params.role = roleFilter.value;
  }

  if (searchQuery.value) {
    params.search = searchQuery.value;
  }

  userStore.fetchUsers(params);
};

const changePage = (page) => {
  const params = {
    page,
    limit: 10,
  };

  if (roleFilter.value) {
    params.role = roleFilter.value;
  }

  if (searchQuery.value) {
    params.search = searchQuery.value;
  }

  userStore.fetchUsers(params);
};

const openCreateModal = () => {
  editingUser.value = null;
  formData.value = {
    email: '',
    password: '',
    role: 'PHOTOGRAPHER',
  };
  showUserModal.value = true;
};

const openEditModal = (user) => {
  editingUser.value = user;
  formData.value = {
    email: user.email,
    password: '',
    role: user.role,
  };
  showUserModal.value = true;
};

const closeUserModal = () => {
  showUserModal.value = false;
  editingUser.value = null;
};

const openPasswordModal = (user) => {
  selectedUser.value = user;
  passwordForm.value = {
    newPassword: '',
    confirmPassword: '',
  };
  showNewPassword.value = false;
  showConfirmPassword.value = false;
  showPasswordModal.value = true;
};

const closePasswordModal = () => {
  showPasswordModal.value = false;
  selectedUser.value = null;
  showNewPassword.value = false;
  showConfirmPassword.value = false;
};

const handleSubmit = async () => {
  submitting.value = true;

  try {
    if (editingUser.value) {
      await userStore.updateUser(editingUser.value.id, {
        email: formData.value.email,
        role: formData.value.role,
      });
    } else {
      await userStore.createUser({
        email: formData.value.email,
        password: formData.value.password,
        role: formData.value.role,
      });
    }

    closeUserModal();
    fetchUsers();
  } catch (error) {
    alert(error.message || 'Operation failed');
  } finally {
    submitting.value = false;
  }
};

const handlePasswordChange = async () => {
  if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
    alert('Passwords do not match');
    return;
  }

  submitting.value = true;

  try {
    await userStore.changePassword(selectedUser.value.id, passwordForm.value.newPassword);
    closePasswordModal();
    alert('Password changed successfully');
  } catch (error) {
    alert(error.message || 'Failed to change password');
  } finally {
    submitting.value = false;
  }
};

const confirmDelete = async (user) => {
  if (!confirm(`Are you sure you want to delete ${user.email}? This cannot be undone.`)) {
    return;
  }

  try {
    await userStore.deleteUser(user.id);
    fetchUsers();
  } catch (error) {
    alert(error.message || 'Failed to delete user');
  }
};

const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

onMounted(() => {
  fetchUsers();
});
</script>
