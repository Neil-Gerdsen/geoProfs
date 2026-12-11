<script setup lang="ts">
import AddUserModal from '../../modals/addUserModal.vue'
import AddRoleModal from '../../modals/addRoleModel.vue'
import UpdateRoleModel from '../../modals/updateRoleModel.vue'
import UpdateUserModel from '../../modals/updateUserModel.vue'


definePageMeta({ layout: 'sidebar' })

interface User {
  id: string
  email: string
  username?: string
  user_metadata?: { username?: string }
  roles?: { id: number }[]
  teams?: { id: number }[]
}
interface Role {
  id: number
  name: string
  permissions: string[]
}
interface Team {
  id: number
  team_name: string
}
const users = ref<User[]>([])
const roles = ref<Role[]>([])
const loading = ref(false)
const errorMessage = ref('')
const open = ref(false)
const addRoleOpen = ref(false)
const showUserModalUpdate = ref(false);
const showRoleModalUpdate = ref(false);



const showModalDelete = ref(false)
const selectedUser = ref<User | null>(null)
const selectedRole = ref<Role | null>(null)
const teams = ref<Team[]>([])

const successMessage = ref('')

async function fetchRoles() {
  loading.value = true
  errorMessage.value = ''
  try {
    const response = await $fetch<Role[]>('/api/roles/all')

    roles.value = response.map(role => ({
      id: role.id,
      name: role.name,
      permissions: role.permissions ?? []
    }))


  } catch (error) {
    console.error('Fout bij ophalen gebruikers:', error)
    errorMessage.value = 'Gebruikers konden niet worden opgehaald.'
  } finally {
    loading.value = false
  }

}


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

async function fetchUsers() {
  loading.value = true
  errorMessage.value = ''

  try {
    const [response, userRoleLinks, userTeamLinks] = await Promise.all([
      $fetch<User[]>('/api/user/all'),
      $fetch<{ user_id: string; role_id: number }[]>('/api/user_roles/all'),
      $fetch<{ user_id: string; team_id: number }[]>('/api/user_teams/all')
    ])

    users.value = response.map(user => ({
      id: user.id,
      email: user.email,
      username: user.user_metadata?.username || user.username || '',
      roles: userRoleLinks
        .filter(link => link.user_id === user.id)
        .map(link => ({ id: link.role_id })),
         teams: userTeamLinks
        .filter(link => link.user_id === user.id)
        .map(link => ({ id: link.team_id }))
    }))
  } catch (error) {
    console.error('Fout bij ophalen gebruikers:', error)
    errorMessage.value = 'Gebruikers konden niet worden opgehaald.'
  } finally {
    loading.value = false
  }
}

function refreshData() {
  fetchUsers()
  fetchRoles()
  fetchTeams()
}

// Verwijdermodal openen
function openUserDeleteModal(user: User) {
  selectedUser.value = user
  showModalDelete.value = true
}

function openRoleDeleteModal(role: Role) {
  selectedRole.value = role
  showModalDelete.value = true


}

function openRoleUpdateModal(role: Role) {
  selectedRole.value = role;
  showRoleModalUpdate.value = true;
}

function openUserUpdateModal(user: User) {
  selectedUser.value = user;
  showUserModalUpdate.value = true;
}




// Gebruiker verwijderen
async function confirmDeleteUser() {
  if (!selectedUser.value) {
    return
  }

  try {
    await $fetch(`/api/user/${selectedUser.value.id}`, {
      method: 'DELETE'
    })

    showModalDelete.value = false
    selectedUser.value = null

    await refreshData()

    showSuccess('Gebruiker succesvol verwijderd!')
  } catch (error) {
    console.error('Failed to delete user:', error)
    showSuccess('Gebruiker verwijderen mislukt.')
  }
}

async function confirmDeleteRole() {
  if (!selectedRole.value) {
    return
  }

  try {
    await $fetch(`/api/roles/${selectedRole.value.id}`, {
      method: `DELETE`
    })
    showModalDelete.value = false
    selectedRole.value = null

    await refreshData()
    showSuccess('Gebruiker succesvol verwijderd!')

  } catch (error) {
    console.error('Failed to delete user:', error)
    showSuccess('Gebruiker verwijderen mislukt.')
  }

}

// Succesmelding
function showSuccess(message: string) {
  successMessage.value = message

  setTimeout(() => {
    successMessage.value = ''
  }, 3000)
}

onMounted(() => {
  fetchUsers()
  fetchRoles()
  fetchTeams()
})
</script>

<template>
  <div class="space-y-6">
    <header>
      <h1 class="text-2xl font-bold">Gebruikersbeheer</h1>
    </header>

    <div class="users-page">

      <div class="header">
        <h1>Gebruikers</h1>

        <div class="actions">
          <button @click="refreshData">
            Vernieuwen
          </button>

          <button @click="open = true">
            + User toevoegen
          </button>
          <button @click="addRoleOpen = true">
            + Rol toevoegen
          </button>
        </div>
      </div>

      <!-- Succesmelding -->
      <div v-if="successMessage" class="success-message">
        {{ successMessage }}
      </div>

      <!-- Add User Modal -->
      <AddUserModal v-if="open" @close="open = false" @refresh="refreshData" />
      <AddRoleModal v-if="addRoleOpen" @close="addRoleOpen = false" @create="fetchRoles" />
      <UpdateRoleModel v-if="showRoleModalUpdate && selectedRole" :role="selectedRole"
        @close="showRoleModalUpdate = false" @updated="fetchRoles" />

      <UpdateUserModel v-if="showUserModalUpdate && selectedUser" :user="selectedUser"
        @close="showUserModalUpdate = false" @updated="fetchUsers" />


      <!-- Loading -->
      <p v-if="loading">
        Gebruikers laden...
      </p>

      <!-- Error -->
      <p v-else-if="errorMessage">
        {{ errorMessage }}
      </p>

      <!-- Geen gebruikers -->
      <p v-else-if="users.length === 0">
        Er zijn nog geen gebruikers.
      </p>

      <!-- Gebruikerstabel -->
      <table v-else>
        <thead>
          <tr>
            <th>ID</th>
            <th>Gebruikersnaam</th>
            <th>Email</th>
            <th>Acties</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td>{{ user.id }}</td>
            <td>{{ user.username || '-' }}</td>
            <td>{{ user.email }}</td>
            <UButton class="bg-primary-400 text-white px-4 py-2 rounded hover:bg-primary-500 transition"
              @click="openUserUpdateModal(user)">
              {{ ('edit') }}
            </UButton>
            <td>
              <button class="delete-button" @click="openUserDeleteModal(user)">
                Verwijderen
              </button>
            </td>
          </tr>
        </tbody>


      </table>

      <!-- Delete Confirmation Modal -->
      <UModal v-model:open="showModalDelete" title="Gebruiker verwijderen">
        <template #body>
          <p class="p-4">
            Weet je zeker dat je gebruiker
            <strong>{{ selectedUser?.username || selectedUser?.email }}</strong>
            wilt verwijderen?
          </p>
        </template>

        <template #footer>
          <div class="flex justify-end gap-2">
            <UButton variant="subtle" @click="showModalDelete = false">
              Annuleren
            </UButton>

            <UButton color="error" @click="confirmDeleteUser">
              Verwijderen
            </UButton>
          </div>
        </template>
      </UModal>



    </div>
    <template>
      <div>

        <h1>ID</h1>
        <h1>Naam</h1>
        <h1>Permissions</h1>
        <h1>Acties</h1>

      </div>

      <tbody>
        <div v-for="role in roles" :key="role.id">
          <h1>{{ role.id }}</h1>
          <h1>{{ role.name || '-' }}</h1>
          <h1>{{ role.permissions.join(', ') || 'Geen rechten' }}</h1>
          <UButton class="bg-primary-400 text-white px-4 py-2 rounded hover:bg-primary-500 transition"
            @click="openRoleUpdateModal(role)">
            {{ ('edit') }}
          </UButton>


          <button class="delete-button" @click="openRoleDeleteModal(role)">
            Verwijderen
          </button>

        </div>
      </tbody>



      <!-- Delete Confirmation Modal -->
      <UModal v-model:open="showModalDelete" title="Role verwijderen">
        <template #body>
          <p class="p-4">
            Weet je zeker dat je gebruiker
            <strong>{{ selectedRole?.name }}</strong>
            wilt verwijderen?
          </p>
        </template>

        <template #footer>
          <div class="flex justify-end gap-2">
            <UButton variant="subtle" @click="showModalDelete = false">
              Annuleren
            </UButton>

            <UButton color="error" @click="confirmDeleteRole">
              Verwijderen
            </UButton>
          </div>
        </template>
      </UModal>
    </template>
  </div>
</template>
