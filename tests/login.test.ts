import { describe, expect, it, vi } from 'vitest'
import { useLogin } from '../app/utils/login'

describe('useLogin', () => {
  it('sends credentials and navigates to the dashboard on success', async () => {
    const request = vi.fn().mockResolvedValue(undefined)
    const navigate = vi.fn().mockResolvedValue(undefined)
    const loginState = useLogin(request, navigate)
    loginState.email.value = 'test@example.com'
    loginState.password.value = 'secret'

    await loginState.login()

    expect(request).toHaveBeenCalledWith('/api/login', {
      method: 'POST',
      body: { email: 'test@example.com', password: 'secret' }
    })
    expect(navigate).toHaveBeenCalledWith('/dashboard')
    expect(loginState.error.value).toBe('')
    expect(loginState.loading.value).toBe(false)
  })

  it('shows the server message when the login request fails', async () => {
    const request = vi.fn().mockRejectedValue({
      data: { statusMessage: 'Account geblokkeerd' }
    })
    const navigate = vi.fn()
    const loginState = useLogin(request, navigate)

    await loginState.login()

    expect(loginState.error.value).toBe('Account geblokkeerd')
    expect(navigate).not.toHaveBeenCalled()
    expect(loginState.loading.value).toBe(false)
  })

  it('shows a fallback message when the error has no server message', async () => {
    const request = vi.fn().mockRejectedValue(new Error('Network error'))
    const loginState = useLogin(request, vi.fn())

    await loginState.login()

    expect(loginState.error.value).toBe('Ongeldige inloggegevens')
    expect(loginState.loading.value).toBe(false)
  })
})