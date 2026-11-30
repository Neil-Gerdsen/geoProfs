import { defineEventHandler, createError, getRouterParam, readBody } from 'h3'
import { serverSupabaseClient } from '#supabase/server'

export default defineEventHandler(async (event) => {
  const userId = getRouterParam(event, 'id', { decode: true })

  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'User ID ontbreekt' })
  }

  const { roleIds } = await readBody<{ roleIds: number[] }>(event)

  if (!Array.isArray(roleIds) || !roleIds.every(id => Number.isInteger(id))) {
    throw createError({
      statusCode: 400,
      statusMessage: 'roleIds must be an array of integers'
    })
  }

  const client = await serverSupabaseClient(event)

  // Oude koppelingen verwijderen
  const { error: deleteError } = await client
    .from('user_link')
    .delete()
    .eq('user_id', userId)

  if (deleteError) {
    throw createError({ statusCode: 500, statusMessage: deleteError.message })
  }

  // Nieuwe koppelingen toevoegen
  if (roleIds.length > 0) {
    const { error: insertError } = await client
      .from('user_link')
      .insert(roleIds.map(roleId => ({ user_id: userId, role_id: roleId } as never)))

    if (insertError) {
      throw createError({ statusCode: 500, statusMessage: insertError.message })
    }
  }

  return { success: true }
})