import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'

export default defineEventHandler(async (event) => {
    const user = await serverSupabaseUser(event)
    if (!user) {
        throw createError({ statusCode: 401, statusMessage: 'Niet ingelogd' })
    }

    const userId = user.id ?? user.sub
    const client = await serverSupabaseClient(event)

    const { data, error } = await client
        .from('user_link')
        .select('team_id, teams(id, team_name, manager_id)')
        .eq('user_id', userId)
        .maybeSingle()

    if (error) {
        console.error(error)
        throw createError({ statusCode: 500, statusMessage: 'Ophalen mislukt' })
    }

    return data
})
