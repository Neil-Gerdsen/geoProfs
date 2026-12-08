<script setup lang="ts">
import { computed } from 'vue'

definePageMeta({ layout: 'sidebar' })

const { userName } = await useCurrentUser()

function getInitials(naam?: string | null) {
  const parts = (naam ?? '').trim().split(/\s+/)
  if (!parts[0]) return '?'
  if (parts.length === 1) return parts[0][0]?.toUpperCase() || '?'
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

const statusConfig: Record<string, { label: string, dot: string }> = {
  aanwezig: { label: 'Aanwezig', dot: 'bg-green-500' },
  ziek:     { label: 'Ziek',     dot: 'bg-red-500' },
  vrij:     { label: 'Vrij',     dot: 'bg-amber-500' }
}

const { data } = await useFetch('/api/office/teams')
const teams = computed(() => data.value?.teams ?? [])

const stats = computed(() => [
  { value: 'N/A', label: 'Verlofaanvragen' },
  { value: 'N/A', label: 'Manager(s) met verlof vandaag' },
  { value: 'N/A', label: 'Manager(s) ziek vandaag' },
  { value: 'N/A', label: 'Teams zonder manager vandaag' }
])
</script>

<template>
  <header>
    <h1 class="text-2xl font-bold">Hallo {{ userName.split(' ')[0] }}!</h1>
    <p class="text-xs text-neutral-500 mt-0.5">Hier is je actuele manager overzicht</p>
  </header>

  <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
    <UCard v-for="stat in stats" :key="stat.label" class="bg-black text-white rounded-2xl border-none" :ui="{ body: 'p-6 sm:p-8' }">
      <p class="text-2xl font-semibold">{{ stat.value }}</p>
      <p class="text-xs text-neutral-400 mt-1">{{ stat.label }}</p>
    </UCard>
  </div>

  <UCard class="bg-black text-white rounded-2xl border-none" :ui="{ body: 'p-6 sm:p-8' }">
    <p class="text-2xl font-bold mb-4">Teams</p>

    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      <UCard v-for="team in teams" :key="team.id" :ui="{ body: 'p-5' }">
        <p class="text-lg font-semibold mb-4">{{ team.team_name }}</p>

        <div v-if="team.manager" class="flex items-center gap-3">
          <UAvatar
            :text="getInitials(team.manager.naam || team.manager.email)"
            size="sm"
            class="bg-neutral-800 text-white font-mono font-medium"
          />
          <div class="min-w-0">
            <p class="text-sm truncate">{{ team.manager.naam || team.manager.email }}</p>
            <p class="text-xs text-neutral-400">Manager</p>
          </div>
          <span class="ml-auto flex items-center gap-2 text-xs text-neutral-300 shrink-0">
            {{ statusConfig[team.manager.status]?.label }}
            <span class="size-2.5 rounded-full" :class="statusConfig[team.manager.status]?.dot" />
          </span>
        </div>

        <div v-else class="flex items-center gap-3 text-neutral-500">
          <span class="size-8 rounded-full bg-neutral-900 grid place-content-center text-xs shrink-0">—</span>
          <p class="text-sm">Niet toegewezen</p>
          <span class="ml-auto flex items-center gap-2 text-xs shrink-0">
            Geen manager
            <span class="size-2.5 rounded-full bg-neutral-600" />
          </span>
        </div>
      </UCard>
    </div>
  </UCard>
</template>
