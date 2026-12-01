<script setup lang="ts">
import { ALL_PERMISSIONS } from '~~/types/permissions';
import type { PermissionAction } from '~~/types/permissions';

const props = withDefaults(defineProps<{
    modelValue: PermissionAction[];
    permissions?: readonly PermissionAction[];
}>(), {
    modelValue: () => [],
    permissions: () => ALL_PERMISSIONS
});

const emit = defineEmits<{
    'update:modelValue': [permissions: PermissionAction[]];
}>();

// Alles komt uit de split: rijen = deel voor de ':', kolommen = deel erna
const matrix = computed(() => {
    const rows = new Map<string, Set<string>>();
    const actions = new Set<string>();

    for (const perm of props.permissions) {
        const [resource, action] = perm.split(':');
        if (!resource || !action) continue;

        if (!rows.has(resource)) rows.set(resource, new Set());
        rows.get(resource)!.add(action);
        actions.add(action);
    }

    return {
        actions: [...actions],
        rows: [...rows.entries()].map(([resource, acts]) => ({ resource, actions: acts }))
    };
});

const hasAll = computed(() => props.modelValue.includes('system:all'));

function isChecked(resource: string, action: string) {
    const permission = getPermission(resource, action);
    return permission !== undefined
        && (hasAll.value || props.modelValue.includes(permission));
}

function isDisabled(resource: string, action: string) {
    return hasAll.value && `${resource}:${action}` !== 'system:all';
}

function toggle(resource: string, action: string) {
    const permission = getPermission(resource, action);
    if (!permission) return;

    emit('update:modelValue', props.modelValue.includes(permission)
        ? props.modelValue.filter(current => current !== permission)
        : [...props.modelValue, permission]);
}

function getPermission(resource: string, action: string) {
    return props.permissions.find(permission => permission === `${resource}:${action}`);
}
</script>

<template>
    <div>
        <table class="border-collapse">
            <thead>
                <tr>
                    <th class="p-2 text-left">Resource</th>
                    <th v-for="action in matrix.actions" :key="action" class="p-2 capitalize">
                        {{ action }}
                    </th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="row in matrix.rows" :key="row.resource" class="border-t">
                    <td class="p-2 font-medium capitalize">{{ row.resource }}</td>
                    <td v-for="action in matrix.actions" :key="action" class="p-2 text-center">
                        <input
                            v-if="row.actions.has(action)"
                            type="checkbox"
                            :checked="isChecked(row.resource, action)"
                            :disabled="isDisabled(row.resource, action)"
                            @change="toggle(row.resource, action)"
                        />
                        <span v-else class="text-gray-300">-</span>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</template>