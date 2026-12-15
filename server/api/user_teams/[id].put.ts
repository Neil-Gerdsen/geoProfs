import { defineEventHandler, createError, getRouterParam, readBody } from 'h3'
import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const currentUser = await serverSupabaseUser(event)

  if (!currentUser?.sub) {
    throw createError({ statusCode: 401, statusMessage: 'Inloggen is verplicht' })
  }

  const client = await serverSupabaseClient(event)
  const { data: teamLinks, error: teamError } = await client
    .from('user_link')
    .select('teams(team_name)')
    .eq('user_id', currentUser.sub)

  if (teamError) {
    throw createError({ statusCode: 500, statusMessage: teamError.message })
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

  const { teamId } = await readBody<{ teamId: number | null }>(event)

  if (teamId !== null && !Number.isInteger(teamId)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'teamId must be an integer or null'
    })
  }

  if (teamId !== null) {
    const { data: selectedTeam, error: selectedTeamError } = await client
      .from('teams')
      .select('team_name')
      .eq('id', teamId)
      .single()

    if (selectedTeamError) {
      throw createError({ statusCode: 500, statusMessage: selectedTeamError.message })
    }

    // if (selectedRole.name === 'Admin' || selectedRole.name === 'Office Manager') {
    //   throw createError({ statusCode: 403, statusMessage: 'Alleen een Admin kan deze rol toekennen' })
    // }
  }

  if (teamId === null) {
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
      .upsert({ user_id: userId, team_id: teamId } as never, { onConflict: 'user_id' })

    if (upsertError) {
      throw createError({ statusCode: 500, statusMessage: upsertError.message })
    }
  }

  return { success: true }
})