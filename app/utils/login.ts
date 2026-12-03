import { ref } from 'vue'

type LoginRequest = (
  url: '/api/login',
  options: {
    method: 'POST'
    body: { email: string; password: string }
  }
) => Promise<unknown>

type Navigate = (path: string) => unknown | Promise<unknown>

function getStatusMessage(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('data' in error)) {
    return undefined
  }

  const { data } = error
  if (typeof data !== 'object' || data === null || !('statusMessage' in data)) {
    return undefined
  }

  return typeof data.statusMessage === 'string' ? data.statusMessage : undefined
}

export function useLogin(
  request: LoginRequest = $fetch,
  navigate: Navigate = navigateTo
) {
  const email = ref('')
  const password = ref('')
  const error = ref('')
  const loading = ref(false)

  async function login() {
    error.value = ''
    loading.value = true

    try {
      await request('/api/login', {
        method: 'POST',
        body: {
          email: email.value,
          password: password.value
        }
      })

      await navigate('/dashboard')
    } catch (err) {
      error.value = getStatusMessage(err) || 'Ongeldige inloggegevens'
    } finally {
      loading.value = false
    }
  }

  return { email, password, error, loading, login }
}
