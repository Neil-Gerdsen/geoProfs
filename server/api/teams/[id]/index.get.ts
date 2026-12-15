import { serverSupabaseClient } from '#supabase/server'

export default defineEventHandler(async (event) => {
    const id = getRouterParam(event, 'id')
    const client = await serverSupabaseClient(event)

    const { data, error } = await client
        .from('teams')
        .select('id, team_name, manager_id')
        .eq('id', id)
        .maybeSingle()

    if (error) {
        throw createError({ statusCode: 500, statusMessage: error.message })
    }

    return data
})
