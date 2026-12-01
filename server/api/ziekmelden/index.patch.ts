import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'

export default defineEventHandler(async (event) => {
    const user = await serverSupabaseUser(event)
    if (!user) {
        throw createError({ statusCode: 401, statusMessage: 'Niet ingelogd' })
    }

    const client = await serverSupabaseClient(event)
    const { data, error } = await client
        .from('ziekmeldingen')
        .update({ hersteld_op: new Date().toISOString() })
        .eq('user_id', user.id ?? user.sub)
        .is('hersteld_op', null)
        .select('id')

    if (error) {
        console.error(error)
        throw createError({ statusCode: 500, statusMessage: 'Betermelden mislukt' })
    }

    if (!data?.length) {
        throw createError({ statusCode: 409, statusMessage: 'Je staat niet als ziek gemeld' })
    }

    return { ok: true }
})