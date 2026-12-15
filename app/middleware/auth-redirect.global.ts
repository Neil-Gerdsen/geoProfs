export default defineNuxtRouteMiddleware((to) => {
  const user = useSupabaseUser()

  if (to.path === '/') {
    return navigateTo(user.value ? '/dashboard' : '/login', { replace: true })
  }

  if (to.path === '/login' && user.value) {
    return navigateTo('/dashboard', { replace: true })
  }
})
