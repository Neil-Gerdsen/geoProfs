import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'

export default defineEventHandler(async (event) => {
    const user = await serverSupabaseUser(event)
    if (!user) {
        throw createError({ statusCode: 401, statusMessage: 'Niet ingelogd' })
    }

    const userId = user.id ?? user.sub
    const client = await serverSupabaseClient(event)
    const vandaag = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' })

    // verlof vandaag?
    const { data: verlof, error: verlofFout } = await client
        .from('verlofaanvragen')
        .select('id')
        .eq('user_id', userId)
        .eq('status', 'goedgekeurd')
        .lte('start_datum', vandaag)
        .gte('eind_datum', vandaag)
        .limit(1)

    if (verlofFout) {
        console.error(verlofFout)
        throw createError({ statusCode: 500, statusMessage: 'Ophalen mislukt' })
    }

    // open ziekmelding?
    const { data: ziek, error: ziekFout } = await client
        .from('ziekmeldingen')
        .select('id')
        .eq('user_id', userId)
        .is('hersteld_op', null)
        .maybeSingle()

    if (ziekFout) {
        console.error(ziekFout)
        throw createError({ statusCode: 500, statusMessage: 'Ophalen mislukt' })
    }

    const heeftVerlof = !!verlof?.length
    const isZiek = !!ziek

    // volgorde: 1. vrij, 2. ziek, 3. aanwezig
    const status = heeftVerlof ? 'vrij' : isZiek ? 'ziek' : 'aanwezig'

    return { status, ziek: isZiek }
})