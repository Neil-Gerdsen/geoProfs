import { serverSupabaseClient } from '#supabase/server'

export default defineEventHandler(async (event) => {
    const id = getRouterParam(event, 'id')
    const client = await serverSupabaseClient(event)

    const { data, error } = await client
        .from('user_team')
        .select('id, user_id, team_id')
        .eq('team_id', id)

    if (error) {
        throw createError({ statusCode: 500, statusMessage: error.message })
    }

    return data
})
