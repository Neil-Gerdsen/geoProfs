import { serverSupabaseUser, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
    const user = await serverSupabaseUser(event)
    if (!user) {
        throw createError({ statusCode: 401, statusMessage: 'Niet ingelogd' })
    }
    const userId = user.id ?? user.sub

    const admin = serverSupabaseServiceRole(event)

    const { data: rol, error: rolError } = await admin
        .from('user_link')
        .select('roles(name)')
        .eq('user_id', userId)
        .maybeSingle()
    if (rolError) throw createError({ statusCode: 500, statusMessage: rolError.message })

    const rolNaam = (rol?.roles as any)?.name
    if (!['Office Manager', 'Administrator'].includes(rolNaam)) {
        throw createError({ statusCode: 403, statusMessage: 'Geen toegang' })
    }

    const { data: teams, error: teamsError } = await admin
        .from('teams')
        .select('id, team_name, manager_id')
        .order('team_name')
    if (teamsError) throw createError({ statusCode: 500, statusMessage: teamsError.message })

    const managerIds = [...new Set((teams ?? []).map(t => t.manager_id).filter(Boolean))]
    const vandaag = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' })

    let verlofSet = new Set<string>()
    let ziekSet = new Set<string>()
    if (managerIds.length) {
        const { data: verlof } = await admin
            .from('verlofaanvragen').select('user_id')
            .in('user_id', managerIds).eq('status', 'goedgekeurd')
            .lte('start_datum', vandaag).gte('eind_datum', vandaag)

        const { data: ziek } = await admin
            .from('ziekmeldingen').select('user_id')
            .in('user_id', managerIds).is('hersteld_op', null)

        verlofSet = new Set((verlof ?? []).map(v => v.user_id))
        ziekSet = new Set((ziek ?? []).map(z => z.user_id))
    }

    const { data: userList, error: userError } = await admin.auth.admin.listUsers()
    if (userError) throw createError({ statusCode: 500, statusMessage: userError.message })
    const userMap = new Map(userList.users.map(u => [u.id, u]))

    const { count: openAanvragen, error: countError } = await admin
        .from('verlofaanvragen')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'aangevraagd')
    if (countError) throw createError({ statusCode: 500, statusMessage: countError.message })

    const teamsMetManager = (teams ?? []).map(t => {
        if (!t.manager_id) {
            return { id: t.id, team_name: t.team_name, manager: null }
        }
        const u = userMap.get(t.manager_id)
        const status = verlofSet.has(t.manager_id) ? 'vrij' : ziekSet.has(t.manager_id) ? 'ziek' : 'aanwezig'
        return {
            id: t.id,
            team_name: t.team_name,
            manager: {
                id: t.manager_id,
                naam: u?.user_metadata?.full_name || u?.user_metadata?.name || u?.user_metadata?.display_name || '',
                email: u?.email ?? '',
                status
            }
        }
    })

    return { teams: teamsMetManager, openAanvragen: openAanvragen ?? 0 }
})
