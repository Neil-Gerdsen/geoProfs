import { defineEventHandler, createError, getRouterParam, readBody } from 'h3'
import { serverSupabaseServiceRole, serverSupabaseUser } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const currentUser = await serverSupabaseUser(event)

  if (!currentUser?.sub) {
    throw createError({ statusCode: 401, statusMessage: 'Inloggen is verplicht' })
  }

  const client = serverSupabaseServiceRole(event)
  const { data: roleLinks, error: roleError } = await client
    .from('user_link')
    .select('roles(name)')
    .eq('user_id', currentUser.sub)

  if (roleError) {
    throw createError({ statusCode: 500, statusMessage: roleError.message })
  }

  // const currentRoles = (roleLinks ?? []).flatMap(({ roles }) =>
  //   Array.isArray(roles)
  //     ? roles.map(role => role.name)
  //     : roles?.name
  //       ? [roles.name]
  //       : []
  // )
  // const isAdmin = currentRoles.includes('Admin')
  // const canEditUsers = isAdmin || currentRoles.includes('Office Manager')

  // if (!canEditUsers) {
  //   throw createError({ statusCode: 403, statusMessage: 'Geen toegang om gebruikersrollen te bewerken' })
  // }

  const userId = getRouterParam(event, 'id', { decode: true })

  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'User ID ontbreekt' })
  }

  const { roleId } = await readBody<{ roleId: number | null }>(event)

  if (roleId !== null && !Number.isInteger(roleId)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'roleId must be an integer or null'
    })
  }

  if (roleId !== null) {
    const { data: selectedRole, error: selectedRoleError } = await client
      .from('roles')
      .select('name')
      .eq('id', roleId)
      .single()

    if (selectedRoleError) {
      throw createError({ statusCode: 500, statusMessage: selectedRoleError.message })
    }

    // if (selectedRole.name === 'Admin' || selectedRole.name === 'Office Manager') {
    //   throw createError({ statusCode: 403, statusMessage: 'Alleen een Admin kan deze rol toekennen' })
    // }
  }

  if (roleId === null) {
    const { error: deleteError } = await client
      .from('user_link')
      .delete()
      .eq('user_id', userId)

    if (deleteError) {
      throw createError({ statusCode: 500, statusMessage: deleteError.message })
    }
  } else {
    const { error: upsertError } = await client
      .from('user_link')
      .upsert({ user_id: userId, role_id: roleId } as never, { onConflict: 'user_id' })

    if (upsertError) {
      throw createError({ statusCode: 500, statusMessage: upsertError.message })
    }
  }

  return { success: true }
})