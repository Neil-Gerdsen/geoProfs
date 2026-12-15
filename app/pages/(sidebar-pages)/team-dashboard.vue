<script setup lang="ts">
import { ref, computed } from 'vue'

const datum = ref(new Date())

const weekNummer = computed(() => {
  const d = new Date(Date.UTC(datum.value.getFullYear(), datum.value.getMonth(), datum.value.getDate()))
  const dagNummer = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dagNummer)
  const jaarStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil((((d - jaarStart) / 86400000) + 1) / 7)
})

const { data: myTeams } = await useFetch('/api/me/teams')
const teamId = computed(() => myTeams.value?.[0]?.id ?? null)

const { data: members } = await useFetch(
    () => teamId.value ? `/api/teams/${teamId.value}/members` : null,
    { watch: [teamId] }
)
const aantalLeden = computed(() => members.value?.length ?? 0)
const aantalVerlof = computed(() => members.value?.filter(m => m.status === 'vrij').length ?? 0)
const aantalZiek = computed(() => members.value?.filter(m => m.status === 'ziek').length ?? 0)
const aantalAanwezig = computed(() => members.value?.filter(m => m.status === 'aanwezig').length ?? 0)

definePageMeta({ layout: 'sidebar' })

const supabase = useSupabaseClient()
const userSession = useSupabaseUser()
const { userName } = await useCurrentUser()

function getInitials(naam: string) {
  const parts = naam.trim().split(/\s+/)
  if (parts.length === 1) return parts[0][0]?.toUpperCase() || '?'
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

const stats = computed(() => [
  { value: 'N/A', label: 'Openstaande vragen' },
  { value: aantalVerlof.value, label: 'Teamleden met verlof vandaag' },
  { value: aantalAanwezig.value, label: 'Teamleden aanwezig' },
  { value: aantalZiek.value, label: 'Ziek vandaag' }
])

interface User {
  email: string
  username?: string
  userInitials?: string
}

const loading = ref(false)
const errorMessage = ref('')
const users = ref<User[]>([])

async function fetchUsers() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await $fetch<any[]>('/api/user/all')

    users.value = response.map(user => ({
      email: user.email,
      username: user.user_metadata?.display_name || '',
      userInitials: getInitials(user.user_metadata?.display_name || user.email)
    }))
  } catch (error) {
    console.error('Fout bij ophalen gebruikers:', error)
    errorMessage.value = 'Gebruikers konden niet worden opgehaald.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchUsers()
})

</script>

<template>
  <header>
    <h1 class="text-2xl font-bold">Hallo {{ userName.split(' ')[0] }}!</h1>
    <p class="text-xs text-neutral-500 mt-0.5">Hier is je actuele team overzicht</p>
  </header>

  <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
    <UCard v-for="stat in stats" :key="stat.label" class="bg-black text-white rounded-2xl border-none" :ui="{ body: 'p-6 sm:p-8' }">
      <p class="text-2xl font-semibold">{{ stat.value }}</p>
      <p class="text-xs text-neutral-400 mt-1">{{ stat.label }}</p>
    </UCard>
  </div>

  <UCard class="bg-black text-white rounded-2xl border-none" :ui="{ body: 'p-6 sm:p-8' }">
    <p class="text-2xl font-bold mb-4">Teamaanwezigheid week {{ weekNummer }}</p>
    <div class="flex flex-col gap-4">
      <UCard v-for="user in members" :key="user.id">
        <div class="flex items-center gap-3">

          <UAvatar :text="getInitials(user.username || user.email)" size="sm"
                   class="bg-neutral-800 text-white font-mono font-medium" />
          <p>{{ user.username || user.email }}</p>
          <span class="text-xs text-neutral-400 ml-auto capitalize">{{ user.status }}</span>
          <span
              class="size-2.5 rounded-full shrink-0"
              :class="{
              'bg-green-500': user.status === 'aanwezig',
              'bg-red-500':   user.status === 'ziek',
              'bg-blue-500': user.status === 'vrij'
              }"
          />
        </div>
      </UCard>
    </div>
  </UCard>
</template>

