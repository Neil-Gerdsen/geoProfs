<script setup lang="ts">
import AddTeamModal from '../../modals/addTeamModel.vue'

definePageMeta({ layout: 'sidebar' })

interface Team {
  id: number
  team_name: string
}
interface User {
  id: string
  email: string
  username?: string
  user_metadata?: { username?: string }
  teams?: { id: number }[]
}
const loading = ref(false)
const errorMessage = ref('')
const users = ref<User[]>([])
const teams = ref<Team[]>([])
const addTeamOpen = ref(false)


async function fetchTeams() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await $fetch<Team[]>('/api/teams/all')

    console.log('API response:', response)

    teams.value = response

    console.log('Teams:', teams.value)

  } catch (error) {
    console.error('Fout bij ophalen teams:', error)
    errorMessage.value = 'Teams konden niet worden opgehaald.'
  } finally {
    loading.value = false
  }
}


// async function fetchUsers() {
//   loading.value = true
//   errorMessage.value = ''

//   try {
//     const [response, userTeamLinks] = await Promise.all([
//       $fetch<User[]>('/api/user/all'),
//       $fetch<{ user_id: string; team_id: number }[]>('/api/teams/all')
//     ])

//     users.value = response.map(user => ({
//       id: user.id,
//       email: user.email,
//       username: user.user_metadata?.username || user.username || '',
//       teams: userTeamLinks
//         .filter(link => link.user_id === user.id)
//         .map(link => ({ id: link.team_id }))
//     }))
//   } catch (error) {
//     console.error('Fout bij ophalen gebruikers:', error)
//     errorMessage.value = 'Gebruikers konden niet worden opgehaald.'
//   } finally {
//     loading.value = false
//   }
// }
function refreshData() {
  fetchTeams()
  // fetchUsers()

}
onMounted(() => {
  fetchTeams()
  // fetchUsers()
})


</script>

<template>
  <div class="min-h-screen bg-gray-50 p-6 md:p-10">

    <!-- Acties -->
    <div class="mb-8 flex flex-wrap items-center justify-end gap-3">
      <button
        @click="refreshData"
        class="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
          stroke-width="1.8" stroke="currentColor" class="h-5 w-5">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M16.023 9.348h4.992V4.356M20.5 9.348a8.25 8.25 0 1 0 1.25 5.402" />
        </svg>
        Vernieuwen
      </button>

      <button
        @click="addTeamOpen = true"
        class="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
          stroke-width="2" stroke="currentColor" class="h-5 w-5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14m-7-7h14" />
        </svg>
        Team toevoegen
      </button>
    </div>

    <!-- Modal -->
    <AddTeamModal
      v-if="addTeamOpen"
      @close="addTeamOpen = false"
      @refresh="refreshData"
    />

    <!-- Header -->
    <div class="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 class="text-3xl font-bold tracking-tight text-gray-900">
          Teams beheer
        </h1>
        <p class="mt-2 text-sm text-gray-500">
          Bekijk en beheer alle teams binnen de organisatie.
        </p>
      </div>

      <div class="rounded-xl bg-white px-5 py-3 shadow-sm ring-1 ring-gray-200">
        <p class="text-xs font-medium uppercase tracking-wide text-gray-500">
          Totaal aantal teams
        </p>
        <p class="mt-1 text-2xl font-bold text-indigo-600">
          {{ teams.length }}
        </p>
      </div>
    </div>

    <!-- Loading -->
    <div
      v-if="loading"
      class="flex items-center justify-center rounded-xl bg-white p-12 shadow-sm"
    >
      <div class="flex items-center gap-3 text-gray-500">
        <div class="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent"></div>
        Teams laden...
      </div>
    </div>

    <!-- Error -->
    <div
      v-else-if="errorMessage"
      class="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
    >
      {{ errorMessage }}
    </div>

    <!-- Teams -->
    <div v-else-if="teams.length > 0">

      <div class="mb-4 flex items-center justify-between">
        <h2 class="text-lg font-semibold text-gray-800">
          Alle teams
        </h2>
        <span class="text-sm text-gray-500">
          {{ teams.length }} teams gevonden
        </span>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

        <div
          v-for="team in teams"
          :key="team.id"
          class="group rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-md"
        >
          <div class="flex items-center gap-4">

            <!-- Team icon -->
            <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-100">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke-width="1.8"
                stroke="currentColor"
                class="h-6 w-6"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M18 18.72a9.1 9.1 0 0 0 3.75-.78 3 3 0 0 0-3.75-3.72m-2.25 4.5a9.1 9.1 0 0 1-3.75.78 9.1 9.1 0 0 1-3.75-.78m7.5 0a3 3 0 0 0-7.5 0m7.5 0a5.25 5.25 0 0 0-7.5 0M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 2.25a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0ZM7.5 9a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z"
                />
              </svg>
            </div>

            <div class="min-w-0 flex-1">
              <p class="text-xs font-medium uppercase tracking-wide text-gray-400">
                Team #{{ team.id }}
              </p>
              <h3 class="mt-1 truncate text-base font-semibold text-gray-900">
                {{ team.team_name || 'Naamloos team' }}
              </h3>
            </div>
          </div>

          <div class="mt-5 border-t border-gray-100 pt-4">
            <span class="inline-flex items-center gap-2 text-xs font-medium text-green-600">
              <span class="h-2 w-2 rounded-full bg-green-500"></span>
              Geregistreerd
            </span>
          </div>
        </div>

      </div>
    </div>

    <!-- Empty state -->
    <div
      v-else
      class="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center"
    >
      <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke-width="1.5"
          stroke="currentColor"
          class="h-7 w-7 text-gray-400"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M18 18.72a9.1 9.1 0 0 0 3.75-.78 3 3 0 0 0-3.75-3.72m-2.25 4.5a9.1 9.1 0 0 1-3.75.78 9.1 9.1 0 0 1-3.75-.78m7.5 0a3 3 0 0 0-7.5 0"
          />
        </svg>
      </div>

      <h3 class="mt-4 text-lg font-semibold text-gray-900">
        Geen teams gevonden
      </h3>
      <p class="mt-2 text-sm text-gray-500">
        Er zijn momenteel nog geen teams geregistreerd.
      </p>
    </div>

  </div>
</template>
