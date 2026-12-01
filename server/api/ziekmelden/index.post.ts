import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'

export default defineEventHandler(async (event) => {
    const user = await serverSupabaseUser(event)
    if (!user) {
        throw createError({ statusCode: 401, statusMessage: 'Niet ingelogd' })
    }

    const client = await serverSupabaseClient(event)
    const { error } = await client
        .from('ziekmeldingen')
        .insert({ user_id: user.id ?? user.sub })

    if (error) {
        if (error.code === '23505') {
            throw createError({ statusCode: 409, statusMessage: 'Je bent al ziekgemeld' })
        }
        console.error(error)
        throw createError({ statusCode: 500, statusMessage: 'Ziekmelden mislukt' })
    }

    // later: hier de melding naar de manager toevoegen
    return { ok: true }
})