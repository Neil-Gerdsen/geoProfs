import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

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
    if (ids.length === 0) return []

    const admin = serverSupabaseServiceRole(event)
    const { data: userList, error: userError } = await admin.auth.admin.listUsers()

    if (userError) {
        throw createError({ statusCode: 500, statusMessage: userError.message })
    }

    return userList.users
        .filter(u => ids.includes(u.id))
        .map(u => ({
            id: u.id,
            email: u.email,
            username: u.user_metadata?.display_name || ''
        }))
})