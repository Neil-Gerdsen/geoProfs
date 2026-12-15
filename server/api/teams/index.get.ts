import { serverSupabaseUser, serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
    const user = await serverSupabaseUser(event)
    if (!user) {
        throw createError({ statusCode: 401, statusMessage: 'Niet ingelogd' })
    }

    const admin = serverSupabaseServiceRole(event)

    const { data: teams, error: teamsError } = await admin
        .from('teams')
        .select('id, team_name, manager_id, Gemaakt_op')
        .order('team_name')
    if (teamsError) throw createError({ statusCode: 500, statusMessage: teamsError.message })

    const { data: links, error: linksError } = await admin
        .from('user_link')
        .select('team_id')
    if (linksError) throw createError({ statusCode: 500, statusMessage: linksError.message })

    const ledenPerTeam = new Map<string, number>()
    for (const l of links ?? []) {
        if (!l.team_id) continue
        ledenPerTeam.set(l.team_id, (ledenPerTeam.get(l.team_id) ?? 0) + 1)
    }

    const { data: userList, error: userError } = await admin.auth.admin.listUsers()
    if (userError) throw createError({ statusCode: 500, statusMessage: userError.message })
    const userMap = new Map(userList.users.map(u => [u.id, u]))

    return (teams ?? []).map(t => {
        const u = t.manager_id ? userMap.get(t.manager_id) : null
        const naam = u?.user_metadata?.full_name || u?.user_metadata?.name || u?.user_metadata?.display_name || u?.email || null
        return {
            id: t.id,
            team_name: t.team_name,
            manager: naam,
            leden: ledenPerTeam.get(t.id) ?? 0,
            created_at: t.Gemaakt_op
        }
    })
})
