import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import { serverSupabaseServiceRole, serverSupabaseUser } from '#supabase/server'

interface UpdateUserBody {
  username?: string
  email?: string
  password?: string
}

export default defineEventHandler(async (event) => {
  const currentUser = await serverSupabaseUser(event)

  if (!currentUser) {
    throw createError({ statusCode: 401, statusMessage: 'Inloggen is verplicht' })
  }

  const supabase = serverSupabaseServiceRole(event)
  const { data: roleLink, error: roleError } = await supabase
    .from('user_link')
    .select('roles(name)')
    .eq('user_id', currentUser.id)
    .maybeSingle()

  if (roleError) {
    throw createError({ statusCode: 500, statusMessage: roleError.message })
  }

  const linkedRoles = roleLink?.roles
  const roleNames = Array.isArray(linkedRoles)
    ? linkedRoles.map(role => role.name)
    : linkedRoles?.name ? [linkedRoles.name] : []

  if (!roleNames.some(name => name === 'Office Manager' || name === 'Admin')) {
    throw createError({ statusCode: 403, statusMessage: 'Geen toegang om gebruikers te bewerken' })
  }

  const userId = getRouterParam(event, 'id')
  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'User ID ontbreekt' })
  }

  const body = await readBody<UpdateUserBody>(event)
  if (
    typeof body?.username !== 'string' ||
    !body.username.trim() ||
    typeof body.email !== 'string' ||
    !body.email.trim() ||
    (body.password !== undefined && typeof body.password !== 'string')
  ) {
    throw createError({ statusCode: 400, statusMessage: 'Gebruikersnaam en e-mail zijn verplicht' })
  }

  const { error } = await supabase.auth.admin.updateUserById(userId, {
    email: body.email.trim(),
    user_metadata: { username: body.username.trim() },
    ...(body.password ? { password: body.password } : {}),
  })

  if (error) {
    throw createError({ statusCode: 400, statusMessage: error.message })
  }

  return { success: true }
})
