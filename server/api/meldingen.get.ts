import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'

export default defineEventHandler(async (event) => {
    const user = await serverSupabaseUser(event)
    if (!user) {
        throw createError({ statusCode: 401, statusMessage: 'Niet ingelogd' })
    }

    const client = await serverSupabaseClient(event)
    const { data, error } = await client.rpc('team_ziekmeldingen')

    if (error) {
        if (error.code === 'P0001') {
            throw createError({ statusCode: 403, statusMessage: 'Alleen managers kunnen meldingen zien' })
        }
        console.error(error)
        throw createError({ statusCode: 500, statusMessage: 'Ophalen mislukt' })
    }

    return data ?? []
})