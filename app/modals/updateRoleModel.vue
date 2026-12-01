<template>
    <div class="fixed inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-100">
        <div class="bg-[#1C1E20] rounded-2xl shadow-2xl w-full max-w-xl p-8 border border-gray-800 text-gray-100">
            <!-- Header -->
            <div class="flex justify-between items-center mb-6">
                <h2 class="text-2xl font-semibold text-[#C99E67]">Rol aanpassen</h2>
            </div>

            <!-- Form -->
            <div class="space-y-5">
                <div>
                    <label class="block text-sm text-gray-400 mb-2">role naam</label>
                    <input v-model="form.name" type="text" placeholder="kies role naam"
                        class="w-full px-4 py-2.5 bg-[#2A2D2F] border border-gray-700 rounded-lg text-gray-100 focus:ring-2 focus:ring-[#C99E67] focus:outline-none transition" />
                </div>
                <div>
                    <label class="block mb-1 font-medium text-sm text-gray-200">permissions</label>
                    <PermissionsMatrix v-model="form.permissions" />
                </div>
            </div>

            <p v-if="error" class="text-red-500 mt-4 text-sm">{{ error }}</p>

            <!-- Buttons -->
            <div class="flex justify-end gap-3 mt-8">
                <button class="px-5 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-200 transition"
                    @click="$emit('close')">
                    Annuleren
                </button>
                <button class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition"
                    :disabled="loading" @click="handleSubmit">
                    Wijzigingen opslaan
                </button>
            </div>
        </div>
    </div>
</template>


<script setup lang="ts">
import PermissionsMatrix from '../components/PermissionMatrix.vue';
import type { PermissionAction } from '~~/types/permissions';

interface RoleType {
    id: number;
    name: string;
    permissions: PermissionAction[];
}
const props = defineProps<{
  role: RoleType;
}>();
const emit = defineEmits<{
    close: [];
    updated: [];
}>();

const form = ref({
    name: props.role.name,
    permissions: [...(props.role.permissions ?? [])] as PermissionAction[]
});

const loading = ref(false);
const error = ref("");



async function handleSubmit() {
    error.value = '';

    if (!form.value.name.trim()) {
        error.value = ('roles.required');
        return;
    }

    loading.value = true;

    try {
        await $fetch(`/api/roles/${props.role.id}`, {
            method: 'PUT',
            body: {
                name: form.value.name,
                permissions: form.value.permissions
            }
        });

        emit('updated');
        emit('close');
    } catch (err: unknown) {
        console.error('Error updating role:', err);
        const data = err && typeof err === 'object' && 'data' in err ? err.data : undefined;
        const message =
            data && typeof data === 'object' && data && 'message' in data && typeof data.message === 'string'
                ? data.message
                : undefined;
        error.value = message || ('roles.addError');
    } finally {
        loading.value = false;
    }
}


</script>