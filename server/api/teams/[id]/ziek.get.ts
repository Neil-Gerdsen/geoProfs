import { serverSupabaseClient } from '#supabase/server'

export default defineEventHandler(async (event) => {
    const id = getRouterParam(event, 'id')
    const client = await serverSupabaseClient(event)

    const { data: links, error } = await client
        .from('user_team')
        .select('user_id')
        .eq('team_id', id)

    if (error) {
        throw createError({ statusCode: 500, statusMessage: error.message })
    }

    const ids = (links ?? []).map(l => l.user_id)
    if (ids.length === 0) return { count: 0 }

    const { count, error: ziekError } = await client
        .from('ziekmeldingen')
        .select('user_id', { count: 'exact', head: true })
        .in('user_id', ids)
        .is('hersteld_op', null)

    if (ziekError) {
        throw createError({ statusCode: 500, statusMessage: ziekError.message })
    }

    return { count: count ?? 0 }
})