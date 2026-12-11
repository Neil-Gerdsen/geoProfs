import { createError, defineEventHandler, readBody } from 'h3'
import { serverSupabaseClient } from '#supabase/server'




export default defineEventHandler(async (event) => {
    const body = await readBody<{ team_name?: unknown  }>(event)

    if (
        typeof body?.team_name !== 'string' ||
        !body.team_name.trim()
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Een rolnaam en geldige rechten zijn verplicht'
        })
    }

    const client = await serverSupabaseClient(event)
    const { data, error } = await client
        .from('teams')
        .insert({
            team_name: body.team_name.trim()
        })
        .select('id, team_name')
        .single()

    if (error) {
        console.error('team aanmaken mislukt:', error)
        throw createError({ statusCode: 500, statusMessage: 'team aanmaken mislukt' })
    }

    return data
})
