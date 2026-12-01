import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'

export default defineEventHandler(async (event) => {
    const user = await serverSupabaseUser(event)
    if (!user) {
        throw createError({ statusCode: 401, statusMessage: 'Niet ingelogd' })
    }

    const client = await serverSupabaseClient(event)
    const { data, error } = await client
        .from('ziekmeldingen')
        .select('ziek_vanaf')
        .eq('user_id', user.id ?? user.sub)
        .is('hersteld_op', null)
        .maybeSingle()

    if (error) {
        console.error(error)
        throw createError({ statusCode: 500, statusMessage: 'Ophalen mislukt' })
    }

    return { ziek: !!data, sinds: data?.ziek_vanaf ?? null }
})