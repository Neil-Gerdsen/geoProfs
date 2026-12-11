<template>
  <div class="fixed inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-100">
    <div class="bg-[#1C1E20] rounded-2xl shadow-2xl w-full max-w-xl p-8 border border-gray-800 text-gray-100">
      <h2 class="text-2xl font-semibold text-[#C99E67] mb-6">Gebruiker bewerken</h2>

      <form class="space-y-5" @submit.prevent="handleSubmit">
        <div>
          <label class="block text-sm text-gray-400 mb-2">Gebruikersnaam</label>
          <input v-model="form.username" type="text"
            class="w-full px-4 py-2.5 bg-[#2A2D2F] border border-gray-700 rounded-lg text-gray-100 focus:ring-2 focus:ring-[#C99E67] focus:outline-none transition" />
        </div>

        <div>
          <label class="block text-sm text-gray-400 mb-2">E-mail</label>
          <input v-model="form.email" type="email"
            class="w-full px-4 py-2.5 bg-[#2A2D2F] border border-gray-700 rounded-lg text-gray-100 focus:ring-2 focus:ring-[#C99E67] focus:outline-none transition" />
        </div>

        <div>
          <label class="block text-sm text-gray-400 mb-2">Nieuw wachtwoord (optioneel)</label>
          <input v-model="form.password" type="password" autocomplete="new-password"
            placeholder="Laat leeg om het huidige wachtwoord te behouden"
            class="w-full px-4 py-2.5 bg-[#2A2D2F] border border-gray-700 rounded-lg text-gray-100 focus:ring-2 focus:ring-[#C99E67] focus:outline-none transition" />
        </div>

        <div>
          <label class="block text-sm text-gray-400 mb-2">Rollen</label>
          <USelect v-model="form.selectRolesId" :items="roleItems" :portal="false" placeholder="Selecteer rollen"
            class="w-full" />
        </div>
        <div>
          <label class="block text-sm text-gray-400 mb-2">Teams</label>
          <USelect v-model="form.selectTeamsId" :items="teamsItems" :portal="false" placeholder="Selecteer team"
            class="w-full" />
        </div>
      </form>

      <p v-if="error" class="text-red-500 mt-4 text-sm">{{ error }}</p>

      <div class="flex justify-end gap-3 mt-8">
        <button type="button" class="px-5 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-200 transition"
          @click="emit('close')">Annuleren</button>
        <button type="button" class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition"
          :disabled="loading" @click="handleSubmit">Opslaan</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Role { id: number; name: string; permissions: string[] }
interface Team {id: number; team_name: string;}
interface UserProp {
  id: string
  username: string
  email: string
  roles?: { id: number }[]
  teams?: { id: number}[]
}

const props = defineProps<{ user: UserProp }>()
const emit = defineEmits<{ updated: []; close: [] }>()

const { data: rolesData } = await useFetch<Role[]>('/api/roles/all')
const roleItems = computed(() =>
  (rolesData.value ?? []).map(r => ({ label: r.name, value: r.id }))
)
const { data: teamsData } = await useFetch<Team[]>('/api/teams/all')
const teamsItems = computed(() =>
  (teamsData.value ?? []).map(t => ({ label: t.team_name, value: t.id }))
)
const form = ref({
  username: props.user.username,
  email: props.user.email,
  password: '',
  selectRolesId: props.user.roles?.[0]?.id as number | undefined,
  selectTeamsId: props.user.teams?.[0]?.id as number | undefined,

})

const loading = ref(false)
const error = ref('')

async function handleSubmit() {
  error.value = ''

  if (!form.value.username.trim()) {
    error.value = 'Gebruikersnaam is verplicht'
    return
  }

  if (!form.value.email.trim()) {
    error.value = 'E-mail is verplicht'
    return
  }

  loading.value = true
  try {
    await $fetch(`/api/user/${props.user.id}`, {
      method: 'PUT',
      body: {
        username: form.value.username,
        email: form.value.email,
        ...(form.value.password ? { password: form.value.password } : {}),
      },
    })
    await $fetch(`/api/user_roles/${props.user.id}`, {
      method: 'PUT',
      body: { roleId: form.value.selectRolesId ?? null },
    })
     await $fetch(`/api/user_teams/${props.user.id}`, {
      method: 'PUT',
      body: { teamId: form.value.selectTeamsId ?? null },
    })
    emit('updated')
    emit('close')
  } catch (err: any) {
    error.value = err?.data?.message || 'Opslaan mislukt'
  } finally {
    loading.value = false
  }
}
</script>