import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'

const naarDatum = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' })

export default defineEventHandler(async (event) => {
    const user = await serverSupabaseUser(event)
    if (!user) {
        throw createError({ statusCode: 401, statusMessage: 'Niet ingelogd' })
    }

    const client = await serverSupabaseClient(event)
    const { data, error } = await client
        .from('ziekmeldingen')
        .select('ziek_vanaf, hersteld_op')
        .eq('user_id', user.id ?? user.sub)

    if (error) {
        console.error(error)
        throw createError({ statusCode: 500, statusMessage: 'Ophalen mislukt' })
    }

    const vandaag = naarDatum(new Date())
    const jaarStart = `${vandaag.slice(0, 4)}-01-01`
    const dagen = new Set<string>()

    for (const melding of data ?? []) {
        let van = naarDatum(new Date(melding.ziek_vanaf))
        const tot = melding.hersteld_op ? naarDatum(new Date(melding.hersteld_op)) : vandaag

        if (van < jaarStart) van = jaarStart
        if (tot < van) continue

        const eind = new Date(`${tot}T00:00:00Z`)
        for (let d = new Date(`${van}T00:00:00Z`); d <= eind; d.setUTCDate(d.getUTCDate() + 1)) {
            const dag = d.getUTCDay()
            if (dag !== 0 && dag !== 6) dagen.add(d.toISOString().slice(0, 10))
        }
    }

    return { dagen: dagen.size }
})