import { serverSupabaseClient, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
    const id = getRouterParam(event, 'id')
    const client = await serverSupabaseClient(event)

    const { data: links, error } = await client
        .from('user_team').select('user_id').eq('team_id', id)
    if (error) throw createError({ statusCode: 500, statusMessage: error.message })

    const ids = (links ?? []).map(l => l.user_id)
    if (ids.length === 0) return []

    const vandaag = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' })

    const { data: verlof } = await client
        .from('verlofaanvragen').select('user_id')
        .in('user_id', ids).eq('status', 'goedgekeurd')
        .lte('start_datum', vandaag).gte('eind_datum', vandaag)

    const { data: ziek } = await client
        .from('ziekmeldingen').select('user_id')
        .in('user_id', ids).is('hersteld_op', null)

    const verlofSet = new Set((verlof ?? []).map(v => v.user_id))
    const ziekSet = new Set((ziek ?? []).map(z => z.user_id))

    const admin = serverSupabaseServiceRole(event)
    const { data: userList, error: userError } = await admin.auth.admin.listUsers()
    if (userError) throw createError({ statusCode: 500, statusMessage: userError.message })

    return userList.users
        .filter(u => ids.includes(u.id))
        .map(u => ({
            id: u.id,
            email: u.email,
            username: u.user_metadata?.full_name || u.user_metadata?.name || '',
            status: verlofSet.has(u.id) ? 'vrij' : ziekSet.has(u.id) ? 'ziek' : 'aanwezig'
        }))
})