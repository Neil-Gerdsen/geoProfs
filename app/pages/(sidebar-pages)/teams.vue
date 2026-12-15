<script setup lang="ts">
definePageMeta({ layout: 'sidebar' })

const { data: teams } = await useFetch('/api/teams')

function formatDatum(datum?: string | null) {
  if (!datum) return '—'
  return new Date(datum).toLocaleDateString('nl-NL')
}
</script>

<template>
  <header>
    <h1 class="text-2xl font-bold">Goedemorgen Niek</h1>
    <p class="text-xs text-neutral-500 mt-0.5">Teams:</p>
  </header>

  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <UCard v-for="team in teams" :key="team.id" class="bg-black text-white rounded-2xl border-none" :ui="{ body: 'p-6 sm:p-8' }">
      <div class="flex justify-between items-start mb-4">
        <p>{{ team.team_name }}</p>
        <UButton icon="i-lucide-trash-2" variant="ghost" color="neutral" size="xs" class="text-white" />
      </div>
      <div class="flex flex-col gap-2 text-sm">
        <div class="flex justify-between"><span>Manager</span><span>{{ team.manager || 'Niet toegewezen' }}</span></div>
        <div class="flex justify-between"><span>Leden</span><span>{{ team.leden }}</span></div>
        <div class="flex justify-between"><span>Aangemaakt</span><span>{{ formatDatum(team.created_at) }}</span></div>
      </div>
    </UCard>
  </div>
</template>
